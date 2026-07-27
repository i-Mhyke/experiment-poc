import * as v from 'valibot'

import type { ExperimentId } from '@experiment-memory/contracts'
import { AgencyIdSchema } from '@experiment-memory/contracts'
import {
  countAgencyExperiments,
  countAgencySources,
  countPatternDirections,
  countPublishedExperiments,
  listChannelPatterns,
  listOutcomePatterns,
  listRepeatedPatternEdges,
  listTacticPatterns,
  withAgencyTransaction,
  type AgencyTx,
} from '@experiment-memory/database'

import { getDatabase } from './db'

export type PatternRow = {
  key: string
  label: string
  experimentCount: number
  positiveCount: number
  negativeCount: number
  experimentIds: string[]
}

export type OutcomePatternRow = PatternRow

export type RelationshipPattern = {
  relation: string
  sourceLabel: string
  targetLabel: string
  experimentCount: number
  experimentIds: string[]
}

export type PatternsData = {
  totals: { experiments: number; sources: number; published: number }
  tactics: PatternRow[]
  channels: PatternRow[]
  outcomes: OutcomePatternRow[]
  relationships: RelationshipPattern[]
}

async function enrichPatternRow(
  tx: AgencyTx,
  agencyId: string,
  row: { key: string; label: string; experiment_count: number; experiment_ids: string[] },
  positiveCount?: number,
  negativeCount?: number,
): Promise<PatternRow> {
  const directions =
    positiveCount === undefined
      ? await countPatternDirections(tx, agencyId, row.experiment_ids)
      : { positiveCount: positiveCount ?? 0, negativeCount: negativeCount ?? 0 }

  return {
    key: row.key,
    label: row.label,
    experimentCount: row.experiment_count,
    positiveCount: directions.positiveCount,
    negativeCount: directions.negativeCount,
    experimentIds: row.experiment_ids,
  }
}

export async function loadPatterns(agencyId: string): Promise<PatternsData> {
  const parsedAgency = v.parse(AgencyIdSchema, agencyId)
  const db = getDatabase()

  return withAgencyTransaction(db, parsedAgency, async (tx) => {
    const [experiments, sources, published, tactics, channels, outcomes, relationships] =
      await Promise.all([
        countAgencyExperiments(tx, parsedAgency),
        countAgencySources(tx, parsedAgency),
        countPublishedExperiments(tx, parsedAgency),
        listTacticPatterns(tx, parsedAgency),
        listChannelPatterns(tx, parsedAgency),
        listOutcomePatterns(tx, parsedAgency),
        listRepeatedPatternEdges(tx, parsedAgency),
      ])

    return {
      totals: { experiments, sources, published },
      tactics: await Promise.all(
        tactics.map((row) => enrichPatternRow(tx, parsedAgency, row)),
      ),
      channels: await Promise.all(
        channels.map((row) => enrichPatternRow(tx, parsedAgency, row)),
      ),
      outcomes: outcomes.map((row) => ({
        key: row.key,
        label: row.label,
        experimentCount: row.experiment_count,
        positiveCount: row.positive_count,
        negativeCount: row.negative_count,
        experimentIds: row.experiment_ids,
      })),
      relationships: relationships.map((row) => ({
        relation: row.relation,
        sourceLabel: row.sourceNodeId,
        targetLabel: row.targetNodeId,
        experimentCount: row.experimentCount,
        experimentIds: row.experimentIds as string[],
      })),
    }
  })
}

export type { ExperimentId }
