import { sql } from 'drizzle-orm'

import type { ExperimentId } from '@experiment-memory/contracts'

import type { AgencyTx } from '../tenancy/with-agency-transaction'

export type PatternEdgePair = {
  sourceNodeType: string
  sourceNodeId: string
  relation: string
  targetNodeType: string
  targetNodeId: string
  experimentCount: number
  experimentIds: ExperimentId[]
}

export async function listRepeatedPatternEdges(
  tx: AgencyTx,
  agencyId: string,
  minExperiments = 2,
  limit = 10,
): Promise<PatternEdgePair[]> {
  const rows = await tx.execute(sql`
    SELECT
      source_node_type,
      source_node_id,
      relation,
      target_node_type,
      target_node_id,
      count(distinct experiment_id) AS experiment_count,
      array_agg(distinct experiment_id) AS experiment_ids
    FROM memory_edges
    WHERE agency_id = ${agencyId}::uuid
      AND experiment_id IS NOT NULL
    GROUP BY source_node_type, source_node_id, relation, target_node_type, target_node_id
    HAVING count(distinct experiment_id) >= ${minExperiments}
    ORDER BY experiment_count DESC, relation ASC, target_node_id ASC
    LIMIT ${limit}
  `)

  return ((rows.rows as Array<{
    source_node_type: string
    source_node_id: string
    relation: string
    target_node_type: string
    target_node_id: string
    experiment_count: string
    experiment_ids: string[]
  }>) ?? []).map((row) => ({
    sourceNodeType: row.source_node_type,
    sourceNodeId: row.source_node_id,
    relation: row.relation,
    targetNodeType: row.target_node_type,
    targetNodeId: row.target_node_id,
    experimentCount: Number(row.experiment_count),
    experimentIds: row.experiment_ids as ExperimentId[],
  }))
}

export async function countAgencyExperiments(
  tx: AgencyTx,
  agencyId: string,
): Promise<number> {
  const result = await tx.execute(sql`
    SELECT count(*)::int AS total
    FROM experiments
    WHERE agency_id = ${agencyId}::uuid
  `)

  const row = result.rows[0] as { total: number } | undefined
  return row?.total ?? 0
}

export async function countAgencySources(
  tx: AgencyTx,
  agencyId: string,
): Promise<number> {
  const result = await tx.execute(sql`
    SELECT count(*)::int AS total
    FROM sources
    WHERE agency_id = ${agencyId}::uuid
  `)

  const row = result.rows[0] as { total: number } | undefined
  return row?.total ?? 0
}

export async function countPublishedExperiments(
  tx: AgencyTx,
  agencyId: string,
): Promise<number> {
  const result = await tx.execute(sql`
    SELECT count(*)::int AS total
    FROM experiments
    WHERE agency_id = ${agencyId}::uuid
      AND status = 'ready'
  `)

  const row = result.rows[0] as { total: number } | undefined
  return row?.total ?? 0
}

export async function listTacticPatterns(
  tx: AgencyTx,
  agencyId: string,
  minExperiments = 2,
  limit = 10,
) {
  const rows = await tx.execute(sql`
    SELECT
      c.canonical_name AS key,
      c.display_name AS label,
      count(distinct ec.experiment_id)::int AS experiment_count,
      array_agg(distinct ec.experiment_id) AS experiment_ids
    FROM experiment_concepts ec
    JOIN concepts c
      ON c.agency_id = ec.agency_id
     AND c.id = ec.concept_id
    WHERE ec.agency_id = ${agencyId}::uuid
      AND c.concept_type = 'intervention'
      AND ec.relation = 'uses'
    GROUP BY c.canonical_name, c.display_name
    HAVING count(distinct ec.experiment_id) >= ${minExperiments}
    ORDER BY experiment_count DESC, label ASC
    LIMIT ${limit}
  `)

  return rows.rows as Array<{
    key: string
    label: string
    experiment_count: number
    experiment_ids: string[]
  }>
}

export async function listChannelPatterns(
  tx: AgencyTx,
  agencyId: string,
  minExperiments = 2,
  limit = 10,
) {
  const rows = await tx.execute(sql`
    SELECT
      c.canonical_name AS key,
      c.display_name AS label,
      count(distinct ec.experiment_id)::int AS experiment_count,
      array_agg(distinct ec.experiment_id) AS experiment_ids
    FROM experiment_concepts ec
    JOIN concepts c
      ON c.agency_id = ec.agency_id
     AND c.id = ec.concept_id
    WHERE ec.agency_id = ${agencyId}::uuid
      AND c.concept_type = 'channel'
    GROUP BY c.canonical_name, c.display_name
    HAVING count(distinct ec.experiment_id) >= ${minExperiments}
    ORDER BY experiment_count DESC, label ASC
    LIMIT ${limit}
  `)

  return rows.rows as Array<{
    key: string
    label: string
    experiment_count: number
    experiment_ids: string[]
  }>
}

export async function listOutcomePatterns(
  tx: AgencyTx,
  agencyId: string,
  minExperiments = 2,
  limit = 10,
) {
  const rows = await tx.execute(sql`
    SELECT
      c.canonical_name AS key,
      c.display_name AS label,
      count(distinct em.experiment_id)::int AS experiment_count,
      count(distinct em.experiment_id) FILTER (WHERE em.direction = 'increase')::int AS positive_count,
      count(distinct em.experiment_id) FILTER (WHERE em.direction = 'decrease')::int AS negative_count,
      array_agg(distinct em.experiment_id) AS experiment_ids
    FROM experiment_metrics em
    JOIN concepts c
      ON c.agency_id = em.agency_id
     AND c.id = em.metric_concept_id
    WHERE em.agency_id = ${agencyId}::uuid
    GROUP BY c.canonical_name, c.display_name
    HAVING count(distinct em.experiment_id) >= ${minExperiments}
    ORDER BY experiment_count DESC, label ASC
    LIMIT ${limit}
  `)

  return rows.rows as Array<{
    key: string
    label: string
    experiment_count: number
    positive_count: number
    negative_count: number
    experiment_ids: string[]
  }>
}

export async function countPatternDirections(
  tx: AgencyTx,
  agencyId: string,
  experimentIds: string[],
): Promise<{ positiveCount: number; negativeCount: number }> {
  if (experimentIds.length === 0) {
    return { positiveCount: 0, negativeCount: 0 }
  }

  const result = await tx.execute(sql`
    SELECT
      count(distinct experiment_id) FILTER (WHERE direction = 'increase')::int AS positive_count,
      count(distinct experiment_id) FILTER (WHERE direction = 'decrease')::int AS negative_count
    FROM experiment_metrics
    WHERE agency_id = ${agencyId}::uuid
      AND experiment_id = ANY(${experimentIds}::uuid[])
  `)

  const row = result.rows[0] as { positive_count: number; negative_count: number } | undefined
  return {
    positiveCount: row?.positive_count ?? 0,
    negativeCount: row?.negative_count ?? 0,
  }
}
