import { and, eq } from 'drizzle-orm'

import type { IngestionRunId, SourceId } from '@experiment-memory/contracts'

import type { AgencyTx } from '../tenancy/with-agency-transaction'
import { ingestionRuns } from '../schema'

function nowIso(): string {
  return new Date().toISOString()
}

export type StartIngestionRunParams = {
  sourceId: SourceId
  flueRunId: string
  currentStage?: string
  model?: string
  promptVersion?: string
  schemaVersion?: string
  embeddingVersion?: string
}

export async function startIngestionRun(
  tx: AgencyTx,
  agencyId: string,
  params: StartIngestionRunParams,
): Promise<IngestionRunId> {
  const timestamp = nowIso()
  const [row] = await tx
    .insert(ingestionRuns)
    .values({
      agencyId,
      sourceId: params.sourceId,
      flueRunId: params.flueRunId,
      status: 'running',
      currentStage: params.currentStage ?? null,
      model: params.model ?? null,
      promptVersion: params.promptVersion ?? null,
      schemaVersion: params.schemaVersion ?? null,
      embeddingVersion: params.embeddingVersion ?? null,
      startedAt: timestamp,
      createdAt: timestamp,
    })
    .returning({ id: ingestionRuns.id })

  if (!row) {
    throw new Error('Failed to start ingestion run')
  }

  return row.id as IngestionRunId
}

export type FinishIngestionRunParams = {
  status: 'completed' | 'failed'
  currentStage?: string
  inputCount?: number
  outputCount?: number
  errorCategory?: (typeof ingestionRuns.$inferSelect.errorCategory)
  errorDetail?: string
}

export async function finishIngestionRun(
  tx: AgencyTx,
  runId: IngestionRunId,
  params: FinishIngestionRunParams,
): Promise<void> {
  const timestamp = nowIso()
  await tx
    .update(ingestionRuns)
    .set({
      status: params.status,
      currentStage: params.currentStage ?? null,
      inputCount: params.inputCount ?? null,
      outputCount: params.outputCount ?? null,
      errorCategory: params.errorCategory ?? null,
      errorDetail: params.errorDetail ?? null,
      finishedAt: timestamp,
    })
    .where(eq(ingestionRuns.id, runId))
}

export async function getIngestionRun(
  tx: AgencyTx,
  runId: IngestionRunId,
) {
  const [row] = await tx.select().from(ingestionRuns).where(eq(ingestionRuns.id, runId))
  return row ?? null
}

export async function listIngestionRunsForSource(
  tx: AgencyTx,
  agencyId: string,
  sourceId: SourceId,
) {
  return tx
    .select()
    .from(ingestionRuns)
    .where(and(eq(ingestionRuns.agencyId, agencyId), eq(ingestionRuns.sourceId, sourceId)))
    .orderBy(ingestionRuns.startedAt)
}
