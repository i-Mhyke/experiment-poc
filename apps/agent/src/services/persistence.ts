import type {
  AgencyId,
  ExperimentCandidate,
  ExperimentId,
  IngestionRunId,
  SourceId,
} from '@experiment-memory/contracts'
import type { AgencyTx } from '@experiment-memory/database'
import {
  finishIngestionRun,
  listExperimentsForSource,
  listSourcePassages,
  replaceSourcePassages,
  saveExperimentBatch,
  updateExperimentEmbedding,
  updateExperimentReview,
  updatePassageEmbedding,
  updateSourceStatus,
} from '@experiment-memory/database'
import { buildSearchDocument } from '@experiment-memory/memory'

import type { EmbeddingClient } from './embedding-client'
import type { NormalizedCandidate } from './normalization'
import {
  EMBEDDING_DIMENSIONS,
  EMBEDDING_MODEL,
  EMBEDDING_VERSION,
} from './model-config'

export type PersistExtractionParams = {
  agencyId: AgencyId
  sourceId: SourceId
  ingestionRunId: IngestionRunId
  flueRunId: string
  clientName: string
  industry?: string | null
  candidates: NormalizedCandidate[]
  passages: Array<{
    ordinal: number
    headingPath?: string | null
    locationLabel?: string | null
    passageText: string
    contentHash: string
  }>
}

export type PersistExtractionResult = {
  ingestionRunId: IngestionRunId
  experimentIds: ExperimentId[]
  passageCount: number
  embeddingFailed: boolean
}

export async function persistExtraction(
  tx: AgencyTx,
  embeddingClient: EmbeddingClient,
  params: PersistExtractionParams,
): Promise<PersistExtractionResult> {
  const ingestionRunId = params.ingestionRunId

  await replaceSourcePassages(tx, params.agencyId, params.sourceId, params.passages)
  const storedPassages = await listSourcePassages(tx, params.agencyId, params.sourceId)
  const passageIdByOrdinal = new Map(storedPassages.map((passage) => [passage.ordinal, passage.id]))

  const remappedCandidates: NormalizedCandidate[] = params.candidates.map((candidate) => ({
    ...remapPassageIds(candidate, passageIdByOrdinal),
    status: candidate.status,
    completenessScore: candidate.completenessScore,
    confidenceLabel: candidate.confidenceLabel,
    confidenceReasons: candidate.confidenceReasons,
  }))

  const experimentIds = await saveExperimentBatch(tx, params.agencyId, {
    sourceId: params.sourceId,
    clientName: params.clientName,
    industry: params.industry ?? null,
    searchDocumentBuilder: (candidate) =>
      buildSearchDocument({
        clientName: params.clientName,
        industry: params.industry ?? null,
        problem: candidate.problem,
        hypothesis: candidate.hypothesis,
        intervention: candidate.intervention,
        variablesChanged: candidate.variablesChanged,
        baselineContext: candidate.baselineContext,
        duration: candidate.duration,
        sampleSize: candidate.sampleSize,
        reportedResult: candidate.reportedResult,
        learningText: candidate.learningText,
        metricNames: candidate.metrics.map((metric) => metric.name),
      }),
    items: remappedCandidates,
  })

  for (let index = 0; index < experimentIds.length; index += 1) {
    const candidate = remappedCandidates[index]
    const experimentId = experimentIds[index]
    if (!candidate || !experimentId) {
      continue
    }

    await updateExperimentReview(tx, experimentId, {
      status: candidate.status,
      completenessScore: candidate.completenessScore,
      confidenceLabel: candidate.confidenceLabel,
      confidenceReasons: candidate.confidenceReasons,
    })
  }

  let embeddingFailed = false
  try {
    await embedPassagesAndExperiments(
      tx,
      embeddingClient,
      params.agencyId,
      params.sourceId,
      experimentIds,
    )
  } catch {
    embeddingFailed = true
    await updateSourceStatus(tx, params.sourceId, 'needs_embedding', {
      category: 'embedding_failed',
      detail: 'Embedding generation failed after records were saved',
    })
  }

  if (!embeddingFailed) {
    await updateSourceStatus(tx, params.sourceId, 'ready')
  }

  await finishIngestionRun(tx, ingestionRunId, {
    status: 'completed',
    currentStage: embeddingFailed ? 'needs_embedding' : 'ready',
    inputCount: params.passages.length,
    outputCount: experimentIds.length,
    ...(embeddingFailed
      ? {
          errorCategory: 'embedding_failed' as const,
          errorDetail: 'Records saved without embeddings',
        }
      : {}),
  })

  return {
    ingestionRunId,
    experimentIds,
    passageCount: storedPassages.length,
    embeddingFailed,
  }
}

function remapPassageIds(
  candidate: ExperimentCandidate,
  passageIdByOrdinal: Map<number, string>,
): ExperimentCandidate {
  const remapId = (passageId: string) => {
    const ordinal = Number.parseInt(passageId, 10)
    if (!Number.isNaN(ordinal) && passageIdByOrdinal.has(ordinal)) {
      return passageIdByOrdinal.get(ordinal) ?? passageId
    }
    return passageId
  }

  return {
    ...candidate,
    evidence: candidate.evidence.map((anchor) => ({
      ...anchor,
      passageId: remapId(anchor.passageId) as typeof anchor.passageId,
    })),
    metrics: candidate.metrics.map((metric) => ({
      ...metric,
      evidence: metric.evidence.map((anchor) => ({
        ...anchor,
        passageId: remapId(anchor.passageId) as typeof anchor.passageId,
      })),
    })),
  }
}

export async function embedPassagesAndExperiments(
  tx: AgencyTx,
  embeddingClient: EmbeddingClient,
  agencyId: AgencyId,
  sourceId: SourceId,
  experimentIds: ExperimentId[],
): Promise<void> {
  const timestamp = new Date().toISOString()
  const passages = await listSourcePassages(tx, agencyId, sourceId)

  if (passages.length > 0) {
    const vectors = await embeddingClient.embed(passages.map((passage) => passage.passageText))
    for (let index = 0; index < passages.length; index += 1) {
      const passage = passages[index]
      const vector = vectors[index]
      if (!passage || !vector) {
        throw new Error('Missing passage embedding')
      }

      await updatePassageEmbedding(tx, agencyId, passage.id, vector, {
        embeddingModel: EMBEDDING_MODEL,
        embeddingDimensions: EMBEDDING_DIMENSIONS,
        embeddingVersion: EMBEDDING_VERSION,
        embeddedAt: timestamp,
      })
    }
  }

  if (experimentIds.length > 0) {
    const experimentRows = await listExperimentsForSource(tx, agencyId, sourceId)
    const documents = experimentRows.map((row) => row.searchDocument ?? '')
    const vectors = await embeddingClient.embed(documents)

    for (let index = 0; index < experimentRows.length; index += 1) {
      const row = experimentRows[index]
      const vector = vectors[index]
      if (!row || !vector) {
        throw new Error('Missing experiment embedding')
      }

      await updateExperimentEmbedding(tx, agencyId, row.id, vector, {
        embeddingModel: EMBEDDING_MODEL,
        embeddedAt: timestamp,
      })
    }
  }
}
