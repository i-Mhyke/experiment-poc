import { and, desc, eq, inArray, sql } from 'drizzle-orm'

import type { ConceptType, ExperimentId } from '@experiment-memory/contracts'

import type { AgencyTx } from '../tenancy/with-agency-transaction'
import {
  concepts,
  experimentConcepts,
  experimentMetrics,
  experiments,
  sourcePassages,
} from '../schema'

export type ScoredExperimentCandidate = {
  experimentId: ExperimentId
  score: number
  reason: string
}

export async function searchExperimentsSemantic(
  tx: AgencyTx,
  agencyId: string,
  queryVector: number[],
  limit = 30,
): Promise<ScoredExperimentCandidate[]> {
  const vectorLiteral = `[${queryVector.join(',')}]`
  const rows = await tx
    .select({
      experimentId: experiments.id,
      score: sql<number>`1 - (${experiments.embedding} <=> ${vectorLiteral}::vector)`,
    })
    .from(experiments)
    .where(and(eq(experiments.agencyId, agencyId), sql`${experiments.embedding} IS NOT NULL`))
    .orderBy(sql`${experiments.embedding} <=> ${vectorLiteral}::vector`)
    .limit(limit)

  return rows.map((row) => ({
    experimentId: row.experimentId as ExperimentId,
    score: Number(row.score),
    reason: 'semantic similarity',
  }))
}

export async function searchExperimentsFullText(
  tx: AgencyTx,
  agencyId: string,
  query: string,
  limit = 30,
): Promise<ScoredExperimentCandidate[]> {
  const rows = await tx
    .select({
      experimentId: experiments.id,
      score: sql<number>`ts_rank_cd(${experiments.searchVector}, websearch_to_tsquery('english', ${query}))`,
    })
    .from(experiments)
    .where(
      and(
        eq(experiments.agencyId, agencyId),
        sql`${experiments.searchVector} @@ websearch_to_tsquery('english', ${query})`,
      ),
    )
    .orderBy(desc(sql`ts_rank_cd(${experiments.searchVector}, websearch_to_tsquery('english', ${query}))`))
    .limit(limit)

  return rows.map((row) => ({
    experimentId: row.experimentId as ExperimentId,
    score: Number(row.score),
    reason: 'full-text match',
  }))
}

export async function searchPassagesSemantic(
  tx: AgencyTx,
  agencyId: string,
  queryVector: number[],
  limit = 30,
): Promise<Array<{ passageId: string; experimentId: ExperimentId | null; score: number; reason: string }>> {
  const vectorLiteral = `[${queryVector.join(',')}]`
  const rows = await tx
    .select({
      passageId: sourcePassages.id,
      score: sql<number>`1 - (${sourcePassages.embedding} <=> ${vectorLiteral}::vector)`,
    })
    .from(sourcePassages)
    .where(and(eq(sourcePassages.agencyId, agencyId), sql`${sourcePassages.embedding} IS NOT NULL`))
    .orderBy(sql`${sourcePassages.embedding} <=> ${vectorLiteral}::vector`)
    .limit(limit)

  return rows.map((row) => ({
    passageId: row.passageId,
    experimentId: null,
    score: Number(row.score),
    reason: 'passage semantic similarity',
  }))
}

export async function searchPassagesFullText(
  tx: AgencyTx,
  agencyId: string,
  query: string,
  limit = 30,
): Promise<Array<{ passageId: string; score: number; reason: string }>> {
  const rows = await tx
    .select({
      passageId: sourcePassages.id,
      score: sql<number>`ts_rank_cd(${sourcePassages.searchVector}, websearch_to_tsquery('english', ${query}))`,
    })
    .from(sourcePassages)
    .where(
      and(
        eq(sourcePassages.agencyId, agencyId),
        sql`${sourcePassages.searchVector} @@ websearch_to_tsquery('english', ${query})`,
      ),
    )
    .orderBy(desc(sql`ts_rank_cd(${sourcePassages.searchVector}, websearch_to_tsquery('english', ${query}))`))
    .limit(limit)

  return rows.map((row) => ({
    passageId: row.passageId,
    score: Number(row.score),
    reason: 'passage full-text match',
  }))
}

export async function searchExperimentsByConcepts(
  tx: AgencyTx,
  agencyId: string,
  conceptNames: string[],
  conceptTypes?: ConceptType[],
  limit = 30,
): Promise<ScoredExperimentCandidate[]> {
  if (conceptNames.length === 0) {
    return []
  }

  const normalized = conceptNames.map((name) => name.trim().toLowerCase())
  const filters = [
    eq(experimentConcepts.agencyId, agencyId),
    inArray(concepts.canonicalName, normalized),
  ]

  if (conceptTypes && conceptTypes.length > 0) {
    filters.push(inArray(concepts.conceptType, conceptTypes))
  }

  const rows = await tx
    .select({
      experimentId: experiments.id,
      matchedConcepts: sql<number>`count(distinct ${concepts.id})`,
    })
    .from(experimentConcepts)
    .innerJoin(concepts, and(eq(experimentConcepts.agencyId, concepts.agencyId), eq(experimentConcepts.conceptId, concepts.id)))
    .innerJoin(experiments, and(eq(experimentConcepts.agencyId, experiments.agencyId), eq(experimentConcepts.experimentId, experiments.id)))
    .where(and(...filters))
    .groupBy(experiments.id)
    .orderBy(desc(sql`count(distinct ${concepts.id})`))
    .limit(limit)

  const requested = conceptNames.length
  return rows.map((row) => ({
    experimentId: row.experimentId as ExperimentId,
    score: Number(row.matchedConcepts) / requested,
    reason: 'taxonomy match',
  }))
}

export type GraphEdge = {
  agencyId: string
  sourceNodeType: string
  sourceNodeId: string
  relation: string
  targetNodeType: string
  targetNodeId: string
  experimentId: string | null
  metadata: Record<string, unknown> | null
}

export async function findConceptIdsByCanonicalNames(
  tx: AgencyTx,
  agencyId: string,
  canonicalNames: string[],
): Promise<string[]> {
  if (canonicalNames.length === 0) {
    return []
  }

  const normalized = canonicalNames.map((name) => name.trim().toLowerCase())
  const rows = await tx
    .select({ id: concepts.id })
    .from(concepts)
    .where(
      and(eq(concepts.agencyId, agencyId), inArray(concepts.canonicalName, normalized)),
    )

  return rows.map((row) => row.id)
}

export async function getGraphEdgesForExperiments(
  tx: AgencyTx,
  agencyId: string,
  experimentIds: ExperimentId[],
): Promise<GraphEdge[]> {
  if (experimentIds.length === 0) {
    return []
  }

  const rows = await tx.execute(sql`
    SELECT
      agency_id,
      source_node_type,
      source_node_id,
      relation,
      target_node_type,
      target_node_id,
      experiment_id,
      metadata
    FROM memory_edges
    WHERE agency_id = ${agencyId}::uuid
      AND experiment_id = ANY(${experimentIds}::uuid[])
  `)

  return (
    (rows.rows as Array<{
      agency_id: string
      source_node_type: string
      source_node_id: string
      relation: string
      target_node_type: string
      target_node_id: string
      experiment_id: string | null
      metadata: Record<string, unknown> | null
    }>) ?? []
  ).map((row) => ({
    agencyId: row.agency_id,
    sourceNodeType: row.source_node_type,
    sourceNodeId: row.source_node_id,
    relation: row.relation,
    targetNodeType: row.target_node_type,
    targetNodeId: row.target_node_id,
    experimentId: row.experiment_id,
    metadata: row.metadata,
  }))
}

export async function expandGraphOneHop(
  tx: AgencyTx,
  agencyId: string,
  seedExperimentIds: ExperimentId[],
  limit = 30,
): Promise<ScoredExperimentCandidate[]> {
  if (seedExperimentIds.length === 0) {
    return []
  }

  const rows = await tx.execute(sql`
    WITH seed AS (
      SELECT unnest(${seedExperimentIds}::uuid[]) AS experiment_id
    ),
    one_hop AS (
      SELECT DISTINCT
        e2.experiment_id AS related_experiment_id,
        me.relation,
        me.target_node_type,
        me.target_node_id
      FROM seed s
      JOIN memory_edges me
        ON me.agency_id = ${agencyId}::uuid
       AND me.experiment_id = s.experiment_id
      JOIN memory_edges e2
        ON e2.agency_id = me.agency_id
       AND e2.source_node_type = me.target_node_type
       AND e2.source_node_id = me.target_node_id
       AND e2.experiment_id <> s.experiment_id
    )
    SELECT related_experiment_id, count(*) AS edge_count
    FROM one_hop
    GROUP BY related_experiment_id
    ORDER BY edge_count DESC
    LIMIT ${limit}
  `)

  return ((rows.rows as Array<{ related_experiment_id: string; edge_count: string }>) ?? []).map((row) => ({
    experimentId: row.related_experiment_id as ExperimentId,
    score: Number(row.edge_count) > 1 ? 0.5 : 1.0,
    reason: 'graph expansion',
  }))
}

export async function expandGraphTwoHop(
  tx: AgencyTx,
  agencyId: string,
  seedConceptIds: string[],
  limit = 30,
): Promise<ScoredExperimentCandidate[]> {
  if (seedConceptIds.length === 0) {
    return []
  }

  const rows = await tx.execute(sql`
    WITH seed_concepts AS (
      SELECT unnest(${seedConceptIds}::uuid[]) AS concept_id
    ),
    first_hop AS (
      SELECT DISTINCT
        me.experiment_id,
        me.target_node_type,
        me.target_node_id
      FROM seed_concepts sc
      JOIN memory_edges me
        ON me.agency_id = ${agencyId}::uuid
       AND me.target_node_type = 'concept'
       AND me.target_node_id = sc.concept_id::text
    ),
    second_hop AS (
      SELECT DISTINCT e2.experiment_id AS related_experiment_id
      FROM first_hop fh
      JOIN memory_edges e2
        ON e2.agency_id = ${agencyId}::uuid
       AND e2.source_node_type = fh.target_node_type
       AND e2.source_node_id = fh.target_node_id
       AND e2.experiment_id <> fh.experiment_id
    )
    SELECT related_experiment_id, 1 AS edge_count
    FROM second_hop
    LIMIT ${limit}
  `)

  return ((rows.rows as Array<{ related_experiment_id: string }>) ?? []).map((row) => ({
    experimentId: row.related_experiment_id as ExperimentId,
    score: 0.5,
    reason: 'two-hop graph expansion',
  }))
}

export async function getRelatedExperiments(
  tx: AgencyTx,
  agencyId: string,
  experimentId: ExperimentId,
  limit = 6,
): Promise<Array<{ experimentId: ExperimentId; relation: string; sharedLabel: string }>> {
  const rows = await tx.execute(sql`
    WITH edges AS (
      SELECT
        me.relation,
        me.target_node_type,
        me.target_node_id,
        me.metadata
      FROM memory_edges me
      WHERE me.agency_id = ${agencyId}::uuid
        AND me.experiment_id = ${experimentId}::uuid
    )
    SELECT DISTINCT
      e2.experiment_id AS related_experiment_id,
      e.relation,
      coalesce(e.metadata->>'label', e.target_node_id) AS shared_label
    FROM edges e
    JOIN memory_edges e2
      ON e2.agency_id = ${agencyId}::uuid
     AND e2.source_node_type = e.target_node_type
     AND e2.source_node_id = e.target_node_id
     AND e2.experiment_id <> ${experimentId}::uuid
    LIMIT ${limit}
  `)

  return ((rows.rows as Array<{ related_experiment_id: string; relation: string; shared_label: string }>) ?? []).map((row) => ({
    experimentId: row.related_experiment_id as ExperimentId,
    relation: row.relation,
    sharedLabel: row.shared_label,
  }))
}

export async function explainSemanticPlan(
  tx: AgencyTx,
  agencyId: string,
  queryVector: number[],
) {
  const vectorLiteral = `[${queryVector.join(',')}]`
  const result = await tx.execute(sql`
    EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
    SELECT id
    FROM experiments
    WHERE agency_id = ${agencyId}::uuid
      AND embedding IS NOT NULL
    ORDER BY embedding <=> ${vectorLiteral}::vector
    LIMIT 10
  `)

  return result.rows[0]
}

export async function explainFullTextPlan(
  tx: AgencyTx,
  agencyId: string,
  query: string,
) {
  const result = await tx.execute(sql`
    EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
    SELECT id
    FROM experiments
    WHERE agency_id = ${agencyId}::uuid
      AND search_vector @@ websearch_to_tsquery('english', ${query})
    ORDER BY ts_rank_cd(search_vector, websearch_to_tsquery('english', ${query})) DESC
    LIMIT 10
  `)

  return result.rows[0]
}

export async function explainStructuredPlan(
  tx: AgencyTx,
  agencyId: string,
  conceptName: string,
) {
  const result = await tx.execute(sql`
    EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
    SELECT e.id
    FROM experiment_concepts ec
    JOIN concepts c
      ON c.agency_id = ec.agency_id
     AND c.id = ec.concept_id
    JOIN experiments e
      ON e.agency_id = ec.agency_id
     AND e.id = ec.experiment_id
    WHERE ec.agency_id = ${agencyId}::uuid
      AND c.canonical_name = ${conceptName}
    LIMIT 10
  `)

  return result.rows[0]
}
