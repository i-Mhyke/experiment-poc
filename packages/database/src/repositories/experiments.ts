import { and, asc, count, desc, eq, inArray, sql } from 'drizzle-orm'

import type {
  ConceptType,
  ExperimentCandidate,
  ExperimentId,
  ExperimentStatus,
  SourceId,
} from '@experiment-memory/contracts'

import type { AgencyTx } from '../tenancy/with-agency-transaction'
import {
  clients,
  concepts,
  experimentConcepts,
  experimentEvidence,
  experimentLearnings,
  experimentMetrics,
  experiments,
  learnings,
  sourcePassages,
  sources,
} from '../schema'

function nowIso(): string {
  return new Date().toISOString()
}

function canonicalName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ')
}

const SORTABLE_COLUMNS = {
  updatedAt: experiments.updatedAt,
  createdAt: experiments.createdAt,
  completenessScore: experiments.completenessScore,
  status: experiments.status,
} as const

export type ListExperimentsParams = {
  page: number
  pageSize: number
  sortBy?: keyof typeof SORTABLE_COLUMNS
  sortOrder?: 'asc' | 'desc'
  status?: ExperimentStatus
}

export type ExperimentListItem = {
  id: ExperimentId
  sourceId: SourceId
  clientName: string
  recordType: (typeof experiments.$inferSelect.recordType)
  problem: string | null
  intervention: string | null
  status: ExperimentStatus
  completenessScore: number
  confidenceLabel: (typeof experiments.$inferSelect.confidenceLabel)
  updatedAt: string
}

export type ExperimentDetail = {
  id: ExperimentId
  sourceId: SourceId
  clientName: string
  recordType: (typeof experiments.$inferSelect.recordType)
  problem: string | null
  hypothesis: string | null
  intervention: string | null
  variablesChanged: string | null
  baselineContext: string | null
  duration: string | null
  sampleSize: string | null
  reportedResult: string | null
  evidenceType: (typeof experiments.$inferSelect.evidenceType)
  status: ExperimentStatus
  completenessFlags: (typeof experiments.$inferSelect.completenessFlags)
  completenessScore: number
  confidenceLabel: (typeof experiments.$inferSelect.confidenceLabel)
  confidenceReasons: string[]
  concepts: Array<{
    conceptId: string
    conceptType: ConceptType
    displayName: string
    relation: (typeof experimentConcepts.$inferSelect.relation)
    isPrimary: boolean
  }>
  metrics: Array<{
    metricConceptId: string
    displayName: string
    direction: (typeof experimentMetrics.$inferSelect.direction)
    baselineValue: string | null
    resultValue: string | null
    reportedChange: string | null
    evidenceType: (typeof experimentMetrics.$inferSelect.evidenceType)
  }>
  learnings: Array<{
    learningId: string
    text: string
    relation: (typeof experimentLearnings.$inferSelect.relation)
    evidenceType: (typeof learnings.$inferSelect.evidenceType)
    confidenceLabel: (typeof learnings.$inferSelect.confidenceLabel)
  }>
  evidence: Array<{
    evidenceId: string
    passageId: string
    claimField: string
    excerpt: string
    evidenceType: (typeof experimentEvidence.$inferSelect.evidenceType)
    passageText: string
    locationLabel: string | null
    sourceTitle: string | null
  }>
}

export type SaveExperimentBatchParams = {
  sourceId: SourceId
  clientName: string
  industry?: string | null
  searchDocumentBuilder?: (experiment: ExperimentCandidate) => string
  items: Array<ExperimentCandidate & { id?: ExperimentId }>
}

async function upsertClient(
  tx: AgencyTx,
  agencyId: string,
  clientName: string,
  industry?: string | null,
): Promise<string> {
  const canonical = canonicalName(clientName)
  const timestamp = nowIso()
  const existing = await tx
    .select({ id: clients.id })
    .from(clients)
    .where(and(eq(clients.agencyId, agencyId), eq(clients.canonicalName, canonical)))

  if (existing[0]) {
    if (industry) {
      await tx
        .update(clients)
        .set({ industry, updatedAt: timestamp })
        .where(eq(clients.id, existing[0].id))
    }
    return existing[0].id
  }

  const [created] = await tx
    .insert(clients)
    .values({
      agencyId,
      canonicalName: canonical,
      displayName: clientName.trim(),
      industry: industry ?? null,
      createdAt: timestamp,
      updatedAt: timestamp,
    })
    .returning({ id: clients.id })

  if (!created) {
    throw new Error('Failed to upsert client')
  }

  return created.id
}

async function upsertConcept(
  tx: AgencyTx,
  agencyId: string,
  conceptType: ConceptType,
  name: string,
): Promise<string> {
  const canonical = canonicalName(name)
  const timestamp = nowIso()
  const existing = await tx
    .select({ id: concepts.id })
    .from(concepts)
    .where(
      and(
        eq(concepts.agencyId, agencyId),
        eq(concepts.conceptType, conceptType),
        eq(concepts.canonicalName, canonical),
      ),
    )

  if (existing[0]) {
    return existing[0].id
  }

  const [created] = await tx
    .insert(concepts)
    .values({
      agencyId,
      conceptType,
      canonicalName: canonical,
      displayName: name.trim(),
      aliases: [],
      createdAt: timestamp,
      updatedAt: timestamp,
    })
    .returning({ id: concepts.id })

  if (!created) {
    throw new Error('Failed to upsert concept')
  }

  return created.id
}

function defaultCompletenessFlags() {
  return {
    hypothesis: false,
    intervention: false,
    baselineMetric: false,
    resultMetric: false,
    duration: false,
    sampleSize: false,
    learning: false,
  }
}

function buildSearchDocument(candidate: ExperimentCandidate): string {
  return [
    candidate.problem,
    candidate.hypothesis,
    candidate.intervention,
    candidate.reportedResult,
    candidate.learningText,
  ]
    .filter(Boolean)
    .join('\n')
}

export async function saveExperimentBatch(
  tx: AgencyTx,
  agencyId: string,
  params: SaveExperimentBatchParams,
): Promise<ExperimentId[]> {
  const timestamp = nowIso()
  const clientId = await upsertClient(tx, agencyId, params.clientName, params.industry)
  const experimentIds: ExperimentId[] = []

  for (const item of params.items) {
    const searchDocument = params.searchDocumentBuilder?.(item) ?? buildSearchDocument(item)
    const completenessFlags = defaultCompletenessFlags()
    if (item.hypothesis) completenessFlags.hypothesis = true
    if (item.intervention) completenessFlags.intervention = true
    if (item.metrics.some((m) => m.baselineValue || m.baselineText)) {
      completenessFlags.baselineMetric = true
    }
    if (item.metrics.some((m) => m.resultValue || m.resultText)) {
      completenessFlags.resultMetric = true
    }
    if (item.duration) completenessFlags.duration = true
    if (item.sampleSize) completenessFlags.sampleSize = true
    if (item.learningText) completenessFlags.learning = true

    const completenessScore = Object.values(completenessFlags).filter(Boolean).length

    const [experiment] = await tx
      .insert(experiments)
      .values({
        id: item.id,
        agencyId,
        sourceId: params.sourceId,
        clientId,
        recordType: item.recordType,
        problem: item.problem,
        hypothesis: item.hypothesis,
        intervention: item.intervention,
        variablesChanged: item.variablesChanged,
        baselineContext: item.baselineContext,
        duration: item.duration,
        sampleSize: item.sampleSize,
        reportedResult: item.reportedResult,
        evidenceType: item.evidenceType,
        completenessFlags,
        completenessScore,
        confidenceLabel: completenessScore >= 5 ? 'high' : completenessScore >= 3 ? 'medium' : 'low',
        confidenceReasons: [],
        status: 'needs_review',
        searchDocument,
        createdAt: timestamp,
        updatedAt: timestamp,
      })
      .returning({ id: experiments.id })

    if (!experiment) {
      throw new Error('Failed to save experiment')
    }

    experimentIds.push(experiment.id as ExperimentId)

    if (item.problem) {
      const conceptId = await upsertConcept(tx, agencyId, 'problem', item.problem)
      await tx.insert(experimentConcepts).values({
        agencyId,
        experimentId: experiment.id,
        conceptId,
        relation: 'addresses',
        isPrimary: true,
        createdAt: timestamp,
      })
    }

    if (item.intervention) {
      const conceptId = await upsertConcept(tx, agencyId, 'intervention', item.intervention)
      await tx.insert(experimentConcepts).values({
        agencyId,
        experimentId: experiment.id,
        conceptId,
        relation: 'uses',
        isPrimary: true,
        createdAt: timestamp,
      })
    }

    for (const stage of item.funnelStages) {
      const conceptId = await upsertConcept(tx, agencyId, 'funnel_stage', stage)
      await tx.insert(experimentConcepts).values({
        agencyId,
        experimentId: experiment.id,
        conceptId,
        relation: 'targets',
        isPrimary: false,
        createdAt: timestamp,
      })
    }

    for (const metric of item.metrics) {
      const conceptId = await upsertConcept(tx, agencyId, 'metric', metric.name)
      await tx.insert(experimentMetrics).values({
        agencyId,
        experimentId: experiment.id,
        metricConceptId: conceptId,
        isPrimary: item.metrics[0] === metric,
        direction: metric.direction,
        baselineValue: metric.baselineValue,
        baselineText: metric.baselineText,
        resultValue: metric.resultValue,
        resultText: metric.resultText,
        unit: metric.unit,
        reportedChange: metric.reportedChange,
        evidenceType: metric.evidenceType,
        createdAt: timestamp,
      })
    }

    if (item.learningText) {
      const [learning] = await tx
        .insert(learnings)
        .values({
          agencyId,
          text: item.learningText,
          evidenceType: item.evidenceType,
          confidenceLabel: 'medium',
          createdAt: timestamp,
          updatedAt: timestamp,
        })
        .returning({ id: learnings.id })

      if (learning) {
        await tx.insert(experimentLearnings).values({
          agencyId,
          experimentId: experiment.id,
          learningId: learning.id,
          relation: 'reports',
          createdAt: timestamp,
        })
      }
    }

    for (const anchor of item.evidence) {
      await tx.insert(experimentEvidence).values({
        agencyId,
        experimentId: experiment.id,
        passageId: anchor.passageId,
        claimField: anchor.claimField,
        excerpt: anchor.excerpt,
        evidenceType: item.evidenceType,
        createdAt: timestamp,
      })
    }
  }

  return experimentIds
}

export type MemorySearchParams = {
  page: number
  pageSize: number
  q?: string | undefined
  status?: ExperimentStatus | undefined
  channel?: string | undefined
  tactic?: string | undefined
}

export type MemoryExperimentListItem = {
  id: ExperimentId
  title: string
  hypothesis: string | null
  outcomeSummary: string | null
  status: ExperimentStatus
  sourceCount: number
  confidence: number
  updatedAt: string
}

function confidenceToPercent(label: (typeof experiments.$inferSelect.confidenceLabel)): number {
  switch (label) {
    case 'high':
      return 90
    case 'medium':
      return 65
    default:
      return 35
  }
}

export async function searchMemoryExperiments(
  tx: AgencyTx,
  agencyId: string,
  params: MemorySearchParams,
): Promise<{ items: MemoryExperimentListItem[]; total: number }> {
  if (params.page < 1) {
    throw new Error('page must be >= 1')
  }

  const pageSize = params.pageSize
  const offset = (params.page - 1) * pageSize
  const q = params.q?.trim() || null
  const status = params.status ?? null
  const channel = params.channel?.trim().toLowerCase() || null
  const tactic = params.tactic?.trim().toLowerCase() || null

  const countResult = await tx.execute(sql`
    SELECT count(distinct e.id)::int AS total
    FROM experiments e
    WHERE e.agency_id = ${agencyId}::uuid
      AND (${status}::experiment_status IS NULL OR e.status = ${status}::experiment_status)
      AND (
        ${q}::text IS NULL
        OR e.search_vector @@ websearch_to_tsquery('english', ${q})
        OR e.problem ILIKE '%' || ${q} || '%'
        OR e.hypothesis ILIKE '%' || ${q} || '%'
      )
      AND (
        ${channel}::text IS NULL
        OR EXISTS (
          SELECT 1
          FROM experiment_concepts ec
          JOIN concepts c ON c.agency_id = ec.agency_id AND c.id = ec.concept_id
          WHERE ec.agency_id = e.agency_id
            AND ec.experiment_id = e.id
            AND c.concept_type = 'channel'
            AND c.canonical_name = ${channel}
        )
      )
      AND (
        ${tactic}::text IS NULL
        OR EXISTS (
          SELECT 1
          FROM experiment_concepts ec
          JOIN concepts c ON c.agency_id = ec.agency_id AND c.id = ec.concept_id
          WHERE ec.agency_id = e.agency_id
            AND ec.experiment_id = e.id
            AND c.concept_type = 'intervention'
            AND c.canonical_name = ${tactic}
        )
      )
  `)

  const total = Number((countResult.rows[0] as { total: number } | undefined)?.total ?? 0)

  const rows = await tx.execute(sql`
    SELECT
      e.id,
      coalesce(nullif(trim(e.problem), ''), nullif(trim(e.hypothesis), ''), 'Untitled experiment') AS title,
      e.hypothesis,
      e.reported_result AS outcome_summary,
      e.status,
      1::int AS source_count,
      e.confidence_label,
      e.updated_at
    FROM experiments e
    WHERE e.agency_id = ${agencyId}::uuid
      AND (${status}::experiment_status IS NULL OR e.status = ${status}::experiment_status)
      AND (
        ${q}::text IS NULL
        OR e.search_vector @@ websearch_to_tsquery('english', ${q})
        OR e.problem ILIKE '%' || ${q} || '%'
        OR e.hypothesis ILIKE '%' || ${q} || '%'
      )
      AND (
        ${channel}::text IS NULL
        OR EXISTS (
          SELECT 1
          FROM experiment_concepts ec
          JOIN concepts c ON c.agency_id = ec.agency_id AND c.id = ec.concept_id
          WHERE ec.agency_id = e.agency_id
            AND ec.experiment_id = e.id
            AND c.concept_type = 'channel'
            AND c.canonical_name = ${channel}
        )
      )
      AND (
        ${tactic}::text IS NULL
        OR EXISTS (
          SELECT 1
          FROM experiment_concepts ec
          JOIN concepts c ON c.agency_id = ec.agency_id AND c.id = ec.concept_id
          WHERE ec.agency_id = e.agency_id
            AND ec.experiment_id = e.id
            AND c.concept_type = 'intervention'
            AND c.canonical_name = ${tactic}
        )
      )
    ORDER BY e.updated_at DESC
    LIMIT ${pageSize}
    OFFSET ${offset}
  `)

  const items = ((rows.rows as Array<{
    id: string
    title: string
    hypothesis: string | null
    outcome_summary: string | null
    status: ExperimentStatus
    source_count: number
    confidence_label: (typeof experiments.$inferSelect.confidenceLabel)
    updated_at: string
  }>) ?? []).map((row) => ({
    id: row.id as ExperimentId,
    title: row.title,
    hypothesis: row.hypothesis,
    outcomeSummary: row.outcome_summary,
    status: row.status,
    sourceCount: Number(row.source_count),
    confidence: confidenceToPercent(row.confidence_label),
    updatedAt: row.updated_at,
  }))

  return { items, total }
}

export async function listExperiments(
  tx: AgencyTx,
  agencyId: string,
  params: ListExperimentsParams,
): Promise<{ items: ExperimentListItem[]; total: number }> {
  if (params.page < 1) {
    throw new Error('page must be >= 1')
  }
  if (params.pageSize < 1 || params.pageSize > 100) {
    throw new Error('pageSize must be between 1 and 100')
  }

  const sortBy = params.sortBy ?? 'updatedAt'
  if (!(sortBy in SORTABLE_COLUMNS)) {
    throw new Error(`Invalid sort column: ${sortBy}`)
  }

  const sortColumn = SORTABLE_COLUMNS[sortBy]
  const order = params.sortOrder === 'asc' ? asc(sortColumn) : desc(sortColumn)
  const filters = [eq(experiments.agencyId, agencyId)]
  if (params.status) {
    filters.push(eq(experiments.status, params.status))
  }

  const whereClause = and(...filters)
  const offset = (params.page - 1) * params.pageSize

  const [totalRow] = await tx
    .select({ total: count() })
    .from(experiments)
    .where(whereClause)

  const rows = await tx
    .select({
      id: experiments.id,
      sourceId: experiments.sourceId,
      clientName: clients.displayName,
      recordType: experiments.recordType,
      problem: experiments.problem,
      intervention: experiments.intervention,
      status: experiments.status,
      completenessScore: experiments.completenessScore,
      confidenceLabel: experiments.confidenceLabel,
      updatedAt: experiments.updatedAt,
    })
    .from(experiments)
    .innerJoin(clients, and(eq(experiments.agencyId, clients.agencyId), eq(experiments.clientId, clients.id)))
    .where(whereClause)
    .orderBy(order)
    .limit(params.pageSize)
    .offset(offset)

  return {
    items: rows.map((row) => ({
      ...row,
      id: row.id as ExperimentId,
      sourceId: row.sourceId as SourceId,
    })),
    total: Number(totalRow?.total ?? 0),
  }
}

export async function getExperimentDetail(
  tx: AgencyTx,
  experimentId: ExperimentId,
): Promise<ExperimentDetail | null> {
  const [experiment] = await tx
    .select({
      id: experiments.id,
      sourceId: experiments.sourceId,
      clientName: clients.displayName,
      recordType: experiments.recordType,
      problem: experiments.problem,
      hypothesis: experiments.hypothesis,
      intervention: experiments.intervention,
      variablesChanged: experiments.variablesChanged,
      baselineContext: experiments.baselineContext,
      duration: experiments.duration,
      sampleSize: experiments.sampleSize,
      reportedResult: experiments.reportedResult,
      evidenceType: experiments.evidenceType,
      status: experiments.status,
      completenessFlags: experiments.completenessFlags,
      completenessScore: experiments.completenessScore,
      confidenceLabel: experiments.confidenceLabel,
      confidenceReasons: experiments.confidenceReasons,
    })
    .from(experiments)
    .innerJoin(clients, and(eq(experiments.agencyId, clients.agencyId), eq(experiments.clientId, clients.id)))
    .where(eq(experiments.id, experimentId))

  if (!experiment) {
    return null
  }

  const conceptRows = await tx
    .select({
      conceptId: concepts.id,
      conceptType: concepts.conceptType,
      displayName: concepts.displayName,
      relation: experimentConcepts.relation,
      isPrimary: experimentConcepts.isPrimary,
    })
    .from(experimentConcepts)
    .innerJoin(concepts, and(eq(experimentConcepts.agencyId, concepts.agencyId), eq(experimentConcepts.conceptId, concepts.id)))
    .where(eq(experimentConcepts.experimentId, experimentId))

  const metricRows = await tx
    .select({
      metricConceptId: concepts.id,
      displayName: concepts.displayName,
      direction: experimentMetrics.direction,
      baselineValue: experimentMetrics.baselineValue,
      resultValue: experimentMetrics.resultValue,
      reportedChange: experimentMetrics.reportedChange,
      evidenceType: experimentMetrics.evidenceType,
    })
    .from(experimentMetrics)
    .innerJoin(concepts, and(eq(experimentMetrics.agencyId, concepts.agencyId), eq(experimentMetrics.metricConceptId, concepts.id)))
    .where(eq(experimentMetrics.experimentId, experimentId))

  const learningRows = await tx
    .select({
      learningId: learnings.id,
      text: learnings.text,
      relation: experimentLearnings.relation,
      evidenceType: learnings.evidenceType,
      confidenceLabel: learnings.confidenceLabel,
    })
    .from(experimentLearnings)
    .innerJoin(learnings, and(eq(experimentLearnings.agencyId, learnings.agencyId), eq(experimentLearnings.learningId, learnings.id)))
    .where(eq(experimentLearnings.experimentId, experimentId))

  const evidenceRows = await tx
    .select({
      evidenceId: experimentEvidence.id,
      passageId: experimentEvidence.passageId,
      claimField: experimentEvidence.claimField,
      excerpt: experimentEvidence.excerpt,
      evidenceType: experimentEvidence.evidenceType,
      passageText: sourcePassages.passageText,
      locationLabel: sourcePassages.locationLabel,
      sourceTitle: sources.title,
    })
    .from(experimentEvidence)
    .innerJoin(sourcePassages, and(eq(experimentEvidence.agencyId, sourcePassages.agencyId), eq(experimentEvidence.passageId, sourcePassages.id)))
    .innerJoin(sources, and(eq(sourcePassages.agencyId, sources.agencyId), eq(sourcePassages.sourceId, sources.id)))
    .where(eq(experimentEvidence.experimentId, experimentId))

  return {
    ...experiment,
    id: experiment.id as ExperimentId,
    sourceId: experiment.sourceId as SourceId,
    confidenceReasons: experiment.confidenceReasons ?? [],
    concepts: conceptRows,
    metrics: metricRows,
    learnings: learningRows,
    evidence: evidenceRows,
  }
}

export type StoredExperimentEmbedding = {
  id: ExperimentId
  searchDocument: string | null
  embedding: number[] | null
  embeddingModel: string | null
  embeddingVersion: string | null
  status: ExperimentStatus
}

export async function listExperimentsForSource(
  tx: AgencyTx,
  agencyId: string,
  sourceId: SourceId,
): Promise<StoredExperimentEmbedding[]> {
  const rows = await tx
    .select({
      id: experiments.id,
      searchDocument: experiments.searchDocument,
      embedding: experiments.embedding,
      extractionModel: experiments.extractionModel,
      status: experiments.status,
    })
    .from(experiments)
    .where(and(eq(experiments.agencyId, agencyId), eq(experiments.sourceId, sourceId)))

  return rows.map((row) => ({
    id: row.id as ExperimentId,
    searchDocument: row.searchDocument,
    embedding: row.embedding ? [...row.embedding] : null,
    embeddingModel: row.extractionModel,
    embeddingVersion: row.extractionModel,
    status: row.status,
  }))
}

export async function updateExperimentEmbedding(
  tx: AgencyTx,
  agencyId: string,
  experimentId: ExperimentId,
  embedding: number[],
  metadata: {
    embeddingModel: string
    embeddedAt: string
  },
): Promise<void> {
  await tx
    .update(experiments)
    .set({
      embedding,
      extractionModel: metadata.embeddingModel,
      updatedAt: nowIso(),
    })
    .where(and(eq(experiments.agencyId, agencyId), eq(experiments.id, experimentId)))
}

export async function updateExperimentReview(
  tx: AgencyTx,
  experimentId: ExperimentId,
  params: {
    status: ExperimentStatus
    completenessScore: number
    confidenceLabel: (typeof experiments.$inferSelect.confidenceLabel)
    confidenceReasons: string[]
  },
): Promise<void> {
  await tx
    .update(experiments)
    .set({
      status: params.status,
      completenessScore: params.completenessScore,
      confidenceLabel: params.confidenceLabel,
      confidenceReasons: params.confidenceReasons,
      updatedAt: nowIso(),
    })
    .where(eq(experiments.id, experimentId))
}

export async function getExperimentsByIds(
  tx: AgencyTx,
  experimentIds: ExperimentId[],
) {
  if (experimentIds.length === 0) {
    return []
  }

  return tx.select().from(experiments).where(inArray(experiments.id, experimentIds))
}
