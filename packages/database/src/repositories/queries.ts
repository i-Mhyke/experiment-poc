import { and, eq } from 'drizzle-orm'

import type {
  AgencyId,
  AskMemoryOutput,
  AnswerFinding,
  CandidateScore,
  QueryId,
} from '@experiment-memory/contracts'

import type { AgencyTx } from '../tenancy/with-agency-transaction'
import { memoryQueries, queryCandidates, queryCitations } from '../schema'

function nowIso(): string {
  return new Date().toISOString()
}

export type CreateMemoryQueryParams = {
  flueRunId: string
  question: string
  detectedConcepts: string[]
  retrievalConfigVersion: string
}

export async function createMemoryQuery(
  tx: AgencyTx,
  agencyId: AgencyId,
  params: CreateMemoryQueryParams,
): Promise<QueryId> {
  const timestamp = nowIso()
  const [row] = await tx
    .insert(memoryQueries)
    .values({
      agencyId,
      flueRunId: params.flueRunId,
      question: params.question,
      detectedConcepts: params.detectedConcepts,
      retrievalConfigVersion: params.retrievalConfigVersion,
      createdAt: timestamp,
      updatedAt: timestamp,
    })
    .returning({ id: memoryQueries.id })

  if (!row) {
    throw new Error('Failed to create memory query')
  }

  return row.id as QueryId
}

export async function saveQueryCandidates(
  tx: AgencyTx,
  agencyId: AgencyId,
  queryId: QueryId,
  candidates: CandidateScore[],
): Promise<void> {
  if (candidates.length === 0) {
    return
  }

  const timestamp = nowIso()
  await tx.insert(queryCandidates).values(
    candidates.map((candidate) => ({
      agencyId,
      queryId,
      experimentId: candidate.experimentId,
      semanticScore: candidate.semanticScore,
      fullTextScore: candidate.fullTextScore,
      taxonomyGraphScore: candidate.taxonomyGraphScore,
      finalScore: candidate.finalScore,
      rank: candidate.rank,
      retrievalReason: candidate.retrievalReason,
      createdAt: timestamp,
    })),
  )
}

export async function finalizeMemoryQuery(
  tx: AgencyTx,
  agencyId: AgencyId,
  queryId: QueryId,
  output: AskMemoryOutput,
): Promise<void> {
  const timestamp = nowIso()
  await tx
    .update(memoryQueries)
    .set({
      answer: output.summary,
      overallPattern:
        output.status === 'success' ? output.overallPattern : output.overallPattern,
      evidenceStrength:
        output.status === 'success' ? output.evidenceStrength : output.evidenceStrength,
      evidenceGaps: output.evidenceGaps,
      updatedAt: timestamp,
    })
    .where(and(eq(memoryQueries.agencyId, agencyId), eq(memoryQueries.id, queryId)))
}

export async function saveQueryCitations(
  tx: AgencyTx,
  agencyId: AgencyId,
  queryId: QueryId,
  findings: AnswerFinding[],
): Promise<void> {
  if (findings.length === 0) {
    return
  }

  const timestamp = nowIso()
  const rows = findings.flatMap((finding, findingIndex) =>
    finding.experimentIds.flatMap((experimentId) =>
      finding.passageIds.map((passageId) => ({
        agencyId,
        queryId,
        experimentId,
        passageId,
        answerFindingIndex: findingIndex,
        createdAt: timestamp,
      })),
    ),
  )

  if (rows.length === 0) {
    return
  }

  await tx.insert(queryCitations).values(rows)
}
