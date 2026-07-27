import type { AgencyId, ExperimentId, SourceId } from '@experiment-memory/contracts'
import type { AgencyTx } from '@experiment-memory/database'
import {
  getSource,
  listExperimentsForSource,
  listSourcePassages,
  updateExperimentEmbedding,
  updatePassageEmbedding,
  updateSourceStatus,
} from '@experiment-memory/database'

import type { EmbeddingClient } from './embedding-client'
import { embedPassagesAndExperiments } from './persistence'
import {
  EMBEDDING_DIMENSIONS,
  EMBEDDING_MODEL,
  EMBEDDING_VERSION,
} from './model-config'

export type StaleEmbeddingRow =
  | {
      kind: 'passage'
      id: string
      text: string
    }
  | {
      kind: 'experiment'
      id: string
      text: string
    }

export function isPassageEmbeddingStale(
  passage: Awaited<ReturnType<typeof listSourcePassages>>[number],
): boolean {
  return (
    passage.embedding === null ||
    passage.embeddingModel !== EMBEDDING_MODEL ||
    passage.embeddingDimensions !== EMBEDDING_DIMENSIONS ||
    passage.embeddingVersion !== EMBEDDING_VERSION
  )
}

export function isExperimentEmbeddingStale(
  experiment: Awaited<ReturnType<typeof listExperimentsForSource>>[number],
): boolean {
  return (
    experiment.embedding === null ||
    experiment.embeddingModel !== EMBEDDING_MODEL ||
    !experiment.searchDocument
  )
}

export async function listStaleEmbeddingRows(
  tx: AgencyTx,
  agencyId: AgencyId,
  sourceId: SourceId,
): Promise<StaleEmbeddingRow[]> {
  const passages = await listSourcePassages(tx, agencyId, sourceId)
  const experiments = await listExperimentsForSource(tx, agencyId, sourceId)

  const stalePassages = passages
    .filter(isPassageEmbeddingStale)
    .map((passage) => ({
      kind: 'passage' as const,
      id: passage.id,
      text: passage.passageText,
    }))

  const staleExperiments = experiments
    .filter(isExperimentEmbeddingStale)
    .map((experiment) => ({
      kind: 'experiment' as const,
      id: experiment.id,
      text: experiment.searchDocument ?? '',
    }))
    .filter((row) => row.text.length > 0)

  return [...stalePassages, ...staleExperiments]
}

export type ReembedSourceResult = {
  status: 'ready' | 'needs_embedding'
  embeddedPassageCount: number
  embeddedExperimentCount: number
  failureCategory?: 'embedding_failed'
  message?: string
}

export async function reembedStaleRows(
  tx: AgencyTx,
  embeddingClient: EmbeddingClient,
  agencyId: AgencyId,
  sourceId: SourceId,
): Promise<ReembedSourceResult> {
  const source = await getSource(tx, sourceId)
  if (!source || source.agencyId !== agencyId) {
    throw new ReembeddingScopeError('Source is not available in the requested agency scope')
  }

  const staleRows = await listStaleEmbeddingRows(tx, agencyId, sourceId)
  if (staleRows.length === 0) {
    await updateSourceStatus(tx, sourceId, 'ready')
    return {
      status: 'ready',
      embeddedPassageCount: 0,
      embeddedExperimentCount: 0,
    }
  }

  const timestamp = new Date().toISOString()
  let embeddedPassageCount = 0
  let embeddedExperimentCount = 0

  try {
    const passageRows = staleRows.filter((row) => row.kind === 'passage')
    const experimentRows = staleRows.filter((row) => row.kind === 'experiment')

    if (passageRows.length > 0) {
      const vectors = await embeddingClient.embed(passageRows.map((row) => row.text))
      for (let index = 0; index < passageRows.length; index += 1) {
        const row = passageRows[index]
        const vector = vectors[index]
        if (!row || !vector) {
          throw new Error('Missing passage embedding')
        }

        await updatePassageEmbedding(tx, agencyId, row.id, vector, {
          embeddingModel: EMBEDDING_MODEL,
          embeddingDimensions: EMBEDDING_DIMENSIONS,
          embeddingVersion: EMBEDDING_VERSION,
          embeddedAt: timestamp,
        })
        embeddedPassageCount += 1
      }
    }

    if (experimentRows.length > 0) {
      const vectors = await embeddingClient.embed(experimentRows.map((row) => row.text))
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
        embeddedExperimentCount += 1
      }
    }
  } catch {
    await updateSourceStatus(tx, sourceId, 'needs_embedding', {
      category: 'embedding_failed',
      detail: 'Partial embedding recovery failed',
    })

    return {
      status: 'needs_embedding',
      embeddedPassageCount,
      embeddedExperimentCount,
      failureCategory: 'embedding_failed',
      message: 'Embedding recovery failed before all stale rows were updated',
    }
  }

  const remaining = await listStaleEmbeddingRows(tx, agencyId, sourceId)
  if (remaining.length > 0) {
    await updateSourceStatus(tx, sourceId, 'needs_embedding', {
      category: 'embedding_failed',
      detail: 'Some embeddings remain stale',
    })
    return {
      status: 'needs_embedding',
      embeddedPassageCount,
      embeddedExperimentCount,
      failureCategory: 'embedding_failed',
      message: 'Some embeddings remain stale',
    }
  }

  await updateSourceStatus(tx, sourceId, 'ready')
  return {
    status: 'ready',
    embeddedPassageCount,
    embeddedExperimentCount,
  }
}

export class ReembeddingScopeError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ReembeddingScopeError'
  }
}

export async function reembedSource(
  tx: AgencyTx,
  embeddingClient: EmbeddingClient,
  agencyId: AgencyId,
  sourceId: SourceId,
): Promise<ReembedSourceResult> {
  return reembedStaleRows(tx, embeddingClient, agencyId, sourceId)
}

export { embedPassagesAndExperiments }
