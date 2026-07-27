import type { CompletenessFlags } from '@experiment-memory/contracts'
import {
  pgEnum,
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  jsonb,
  unique,
  index,
  foreignKey,
  check,
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import { vector } from 'drizzle-orm/pg-core'

import { agencies } from './agencies'
import { tenantUnique, tsvector } from './helpers'
import { clients, sourcePassages, sources } from './sources'

export const recordTypeEnum = pgEnum('record_type', [
  'experiment',
  'intervention',
  'observation',
  'strategy',
])

export const evidenceTypeEnum = pgEnum('evidence_type', [
  'reported',
  'derived',
  'inferred',
])

export const confidenceLabelEnum = pgEnum('confidence_label', [
  'high',
  'medium',
  'low',
])

export const experimentStatusEnum = pgEnum('experiment_status', [
  'ready',
  'needs_review',
  'rejected',
])

export const conceptTypeEnum = pgEnum('concept_type', [
  'problem',
  'intervention',
  'metric',
  'funnel_stage',
  'channel',
  'industry',
  'variable',
  'tag',
])

export const conceptRelationEnum = pgEnum('concept_relation', [
  'addresses',
  'uses',
  'affects',
  'targets',
  'belongs_to',
  'tagged_with',
])

export const learningRelationEnum = pgEnum('learning_relation', [
  'reports',
  'generates',
])

export const metricDirectionEnum = pgEnum('metric_direction', [
  'increase',
  'decrease',
  'neutral',
  'unknown',
])

export const experiments = pgTable(
  'experiments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    agencyId: uuid('agency_id')
      .notNull()
      .references(() => agencies.id, { onDelete: 'cascade' }),
    sourceId: uuid('source_id').notNull(),
    clientId: uuid('client_id').notNull(),
    recordType: recordTypeEnum('record_type').notNull(),
    problem: text('problem'),
    hypothesis: text('hypothesis'),
    intervention: text('intervention'),
    variablesChanged: text('variables_changed'),
    baselineContext: text('baseline_context'),
    duration: text('duration'),
    sampleSize: text('sample_size'),
    reportedResult: text('reported_result'),
    evidenceType: evidenceTypeEnum('evidence_type').notNull(),
    completenessFlags: jsonb('completeness_flags').$type<CompletenessFlags>().notNull(),
    completenessScore: integer('completeness_score').notNull(),
    confidenceLabel: confidenceLabelEnum('confidence_label').notNull(),
    confidenceReasons: jsonb('confidence_reasons').$type<string[]>().notNull(),
    status: experimentStatusEnum('status').notNull().default('needs_review'),
    searchDocument: text('search_document'),
    searchVector: tsvector('search_vector'),
    embedding: vector('embedding', { dimensions: 1536 }),
    extractionModel: text('extraction_model'),
    promptVersion: text('prompt_version'),
    schemaVersion: text('schema_version'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [
    unique(tenantUnique('experiments')).on(table.agencyId, table.id),
    foreignKey({
      columns: [table.agencyId, table.sourceId],
      foreignColumns: [sources.agencyId, sources.id],
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.agencyId, table.clientId],
      foreignColumns: [clients.agencyId, clients.id],
    }).onDelete('restrict'),
    index('experiments_agency_id_idx').on(table.agencyId),
    index('experiments_agency_id_source_id_idx').on(table.agencyId, table.sourceId),
    index('experiments_agency_id_client_id_idx').on(table.agencyId, table.clientId),
    index('experiments_agency_id_status_updated_at_idx').on(
      table.agencyId,
      table.status,
      table.updatedAt,
    ),
    check('experiments_completeness_score_range', sql`${table.completenessScore} >= 0 AND ${table.completenessScore} <= 7`),
  ],
)

export const concepts = pgTable(
  'concepts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    agencyId: uuid('agency_id')
      .notNull()
      .references(() => agencies.id, { onDelete: 'cascade' }),
    conceptType: conceptTypeEnum('concept_type').notNull(),
    canonicalName: text('canonical_name').notNull(),
    displayName: text('display_name').notNull(),
    aliases: jsonb('aliases').$type<string[]>().notNull().default([]),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [
    unique(tenantUnique('concepts')).on(table.agencyId, table.id),
    unique('concepts_agency_id_type_canonical_name_unique').on(
      table.agencyId,
      table.conceptType,
      table.canonicalName,
    ),
    index('concepts_agency_id_idx').on(table.agencyId),
  ],
)

export const experimentConcepts = pgTable(
  'experiment_concepts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    agencyId: uuid('agency_id')
      .notNull()
      .references(() => agencies.id, { onDelete: 'cascade' }),
    experimentId: uuid('experiment_id').notNull(),
    conceptId: uuid('concept_id').notNull(),
    relation: conceptRelationEnum('relation').notNull(),
    isPrimary: boolean('is_primary').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [
    unique(tenantUnique('experiment_concepts')).on(table.agencyId, table.id),
    unique('experiment_concepts_agency_id_experiment_concept_relation_unique').on(
      table.agencyId,
      table.experimentId,
      table.conceptId,
      table.relation,
    ),
    foreignKey({
      columns: [table.agencyId, table.experimentId],
      foreignColumns: [experiments.agencyId, experiments.id],
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.agencyId, table.conceptId],
      foreignColumns: [concepts.agencyId, concepts.id],
    }).onDelete('restrict'),
    index('experiment_concepts_agency_id_idx').on(table.agencyId),
    index('experiment_concepts_agency_id_experiment_id_idx').on(table.agencyId, table.experimentId),
    index('experiment_concepts_agency_id_concept_id_idx').on(table.agencyId, table.conceptId),
  ],
)

export const experimentMetrics = pgTable(
  'experiment_metrics',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    agencyId: uuid('agency_id')
      .notNull()
      .references(() => agencies.id, { onDelete: 'cascade' }),
    experimentId: uuid('experiment_id').notNull(),
    metricConceptId: uuid('metric_concept_id').notNull(),
    isPrimary: boolean('is_primary').notNull().default(false),
    direction: metricDirectionEnum('direction').notNull(),
    baselineValue: text('baseline_value'),
    baselineText: text('baseline_text'),
    resultValue: text('result_value'),
    resultText: text('result_text'),
    unit: text('unit'),
    reportedChange: text('reported_change'),
    evidenceType: evidenceTypeEnum('evidence_type').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [
    unique(tenantUnique('experiment_metrics')).on(table.agencyId, table.id),
    unique('experiment_metrics_agency_id_experiment_metric_role_unique').on(
      table.agencyId,
      table.experimentId,
      table.metricConceptId,
      table.isPrimary,
    ),
    foreignKey({
      columns: [table.agencyId, table.experimentId],
      foreignColumns: [experiments.agencyId, experiments.id],
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.agencyId, table.metricConceptId],
      foreignColumns: [concepts.agencyId, concepts.id],
    }).onDelete('restrict'),
    index('experiment_metrics_agency_id_idx').on(table.agencyId),
    index('experiment_metrics_agency_id_experiment_id_idx').on(table.agencyId, table.experimentId),
    index('experiment_metrics_agency_id_metric_concept_id_idx').on(table.agencyId, table.metricConceptId),
  ],
)

export const learnings = pgTable(
  'learnings',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    agencyId: uuid('agency_id')
      .notNull()
      .references(() => agencies.id, { onDelete: 'cascade' }),
    text: text('text').notNull(),
    evidenceType: evidenceTypeEnum('evidence_type').notNull(),
    confidenceLabel: confidenceLabelEnum('confidence_label').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [
    unique(tenantUnique('learnings')).on(table.agencyId, table.id),
    index('learnings_agency_id_idx').on(table.agencyId),
  ],
)

export const experimentLearnings = pgTable(
  'experiment_learnings',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    agencyId: uuid('agency_id')
      .notNull()
      .references(() => agencies.id, { onDelete: 'cascade' }),
    experimentId: uuid('experiment_id').notNull(),
    learningId: uuid('learning_id').notNull(),
    relation: learningRelationEnum('relation').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [
    unique(tenantUnique('experiment_learnings')).on(table.agencyId, table.id),
    unique('experiment_learnings_agency_id_experiment_learning_relation_unique').on(
      table.agencyId,
      table.experimentId,
      table.learningId,
      table.relation,
    ),
    foreignKey({
      columns: [table.agencyId, table.experimentId],
      foreignColumns: [experiments.agencyId, experiments.id],
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.agencyId, table.learningId],
      foreignColumns: [learnings.agencyId, learnings.id],
    }).onDelete('restrict'),
    index('experiment_learnings_agency_id_idx').on(table.agencyId),
    index('experiment_learnings_agency_id_experiment_id_idx').on(table.agencyId, table.experimentId),
    index('experiment_learnings_agency_id_learning_id_idx').on(table.agencyId, table.learningId),
  ],
)

export const experimentEvidence = pgTable(
  'experiment_evidence',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    agencyId: uuid('agency_id')
      .notNull()
      .references(() => agencies.id, { onDelete: 'cascade' }),
    experimentId: uuid('experiment_id').notNull(),
    passageId: uuid('passage_id').notNull(),
    claimField: text('claim_field').notNull(),
    excerpt: text('excerpt').notNull(),
    evidenceType: evidenceTypeEnum('evidence_type').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [
    unique(tenantUnique('experiment_evidence')).on(table.agencyId, table.id),
    foreignKey({
      columns: [table.agencyId, table.experimentId],
      foreignColumns: [experiments.agencyId, experiments.id],
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.agencyId, table.passageId],
      foreignColumns: [sourcePassages.agencyId, sourcePassages.id],
    }).onDelete('restrict'),
    index('experiment_evidence_agency_id_idx').on(table.agencyId),
    index('experiment_evidence_agency_id_experiment_id_idx').on(table.agencyId, table.experimentId),
    index('experiment_evidence_agency_id_passage_id_idx').on(table.agencyId, table.passageId),
  ],
)
