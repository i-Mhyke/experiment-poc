import type {
  AgencyId,
  ExperimentId,
  IngestionRunId,
  SourceId,
} from '@experiment-memory/contracts'
import type { AgencyTx, Database } from '@experiment-memory/database'
import {
  finishIngestionRun,
  listExperimentsForSource,
  listSourcePassages,
  replaceSourcePassages,
  saveExperimentBatch,
  updateExperimentEmbedding,
  updatePassageEmbedding,
  updateSourceStatus,
  withAgencyTransaction,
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
    id: string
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
  db: Database,
  embeddingClient: EmbeddingClient,
  params: PersistExtractionParams,
): Promise<PersistExtractionResult> {
  const persistableCandidates = params.candidates.filter(
    (candidate) => candidate.status !== 'rejected',
  )

  const writeResult = await withAgencyTransaction(db, params.agencyId, async (tx) => {
    await replaceSourcePassages(tx, params.agencyId, params.sourceId, params.passages)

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
      items: persistableCandidates,
    })

    const storedPassages = await listSourcePassages(tx, params.agencyId, params.sourceId)

    return {
      experimentIds,
      passageCount: storedPassages.length,
    }
  })

  let embeddingFailed = false
  try {
    await embedPassagesAndExperiments(db, embeddingClient, params.agencyId, params.sourceId, writeResult.experimentIds)
  } catch {
    embeddingFailed = true
  }

  await withAgencyTransaction(db, params.agencyId, async (tx) => {
    if (embeddingFailed) {
      await updateSourceStatus(tx, params.sourceId, 'needs_embedding', {
        category: 'embedding_failed',
        detail: 'Embedding generation failed after records were saved',
      })
    } else {
      await updateSourceStatus(tx, params.sourceId, 'ready')
    }

    await finishIngestionRun(tx, params.ingestionRunId, {
      status: 'completed',
      currentStage: embeddingFailed ? 'needs_embedding' : 'ready',
      inputCount: params.passages.length,
      outputCount: writeResult.experimentIds.length,
      ...(embeddingFailed
        ? {
            errorCategory: 'embedding_failed' as const,
            errorDetail: 'Records saved without embeddings',
          }
        : {}),
    })
  })

  return {
    ingestionRunId: params.ingestionRunId,
    experimentIds: writeResult.experimentIds,
    passageCount: writeResult.passageCount,
    embeddingFailed,
  }
}

export async function embedPassagesAndExperiments(
  db: Database,
  embeddingClient: EmbeddingClient,
  agencyId: AgencyId,
  sourceId: SourceId,
  experimentIds: ExperimentId[],
): Promise<void> {
  const snapshot = await withAgencyTransaction(db, agencyId, async (tx) => {
    const passages = await listSourcePassages(tx, agencyId, sourceId)
    const experimentRows =
      experimentIds.length > 0
        ? await listExperimentsForSource(tx, agencyId, sourceId)
        : []

    return {
      passages,
      experimentRows,
    }
  })

  const timestamp = new Date().toISOString()
  const passageVectors =
    snapshot.passages.length > 0
      ? await embeddingClient.embed(snapshot.passages.map((passage) => passage.passageText))
      : []
  const experimentVectors =
    snapshot.experimentRows.length > 0
      ? await embeddingClient.embed(
          snapshot.experimentRows.map((row) => row.searchDocument ?? ''),
        )
      : []

  await withAgencyTransaction(db, agencyId, async (tx) => {
    await applyPassageEmbeddings(tx, agencyId, snapshot.passages, passageVectors, timestamp)
    await applyExperimentEmbeddings(tx, agencyId, snapshot.experimentRows, experimentVectors, timestamp)
  })
}

async function applyPassageEmbeddings(
  tx: AgencyTx,
  agencyId: AgencyId,
  passages: Array<{ id: string; passageText: string }>,
  vectors: number[][],
  timestamp: string,
) {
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

async function applyExperimentEmbeddings(
  tx: AgencyTx,
  agencyId: AgencyId,
  experimentRows: Array<{ id: string; searchDocument: string | null }>,
  vectors: number[][],
  timestamp: string,
) {
  for (let index = 0; index < experimentRows.length; index += 1) {
    const row = experimentRows[index]
    const vector = vectors[index]
    if (!row || !vector) {
      throw new Error('Missing experiment embedding')
    }

    await updateExperimentEmbedding(tx, agencyId, row.id as ExperimentId, vector, {
      embeddingModel: EMBEDDING_MODEL,
      embeddedAt: timestamp,
    })
  }
}
