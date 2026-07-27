import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  doublePrecision,
  jsonb,
  unique,
  index,
  foreignKey,
  check,
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

import { agencies } from './agencies'
import { confidenceLabelEnum } from './experiments'
import { tenantUnique } from './helpers'
import { experiments } from './experiments'
import { sourcePassages } from './sources'

export const memoryQueries = pgTable(
  'memory_queries',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    agencyId: uuid('agency_id')
      .notNull()
      .references(() => agencies.id, { onDelete: 'cascade' }),
    flueRunId: text('flue_run_id').notNull(),
    question: text('question').notNull(),
    detectedConcepts: jsonb('detected_concepts').$type<string[]>().notNull().default([]),
    retrievalConfigVersion: text('retrieval_config_version').notNull(),
    answer: text('answer'),
    overallPattern: text('overall_pattern'),
    evidenceStrength: confidenceLabelEnum('evidence_strength'),
    evidenceGaps: jsonb('evidence_gaps').$type<string[]>().notNull().default([]),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [
    unique(tenantUnique('memory_queries')).on(table.agencyId, table.id),
    index('memory_queries_agency_id_idx').on(table.agencyId),
    index('memory_queries_agency_id_created_at_idx').on(table.agencyId, table.createdAt),
  ],
)

export const queryCandidates = pgTable(
  'query_candidates',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    agencyId: uuid('agency_id')
      .notNull()
      .references(() => agencies.id, { onDelete: 'cascade' }),
    queryId: uuid('query_id').notNull(),
    experimentId: uuid('experiment_id').notNull(),
    semanticScore: doublePrecision('semantic_score').notNull(),
    fullTextScore: doublePrecision('full_text_score').notNull(),
    taxonomyGraphScore: doublePrecision('taxonomy_graph_score').notNull(),
    finalScore: doublePrecision('final_score').notNull(),
    rank: integer('rank').notNull(),
    retrievalReason: text('retrieval_reason').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [
    unique(tenantUnique('query_candidates')).on(table.agencyId, table.id),
    unique('query_candidates_agency_id_query_id_experiment_id_unique').on(
      table.agencyId,
      table.queryId,
      table.experimentId,
    ),
    foreignKey({
      columns: [table.agencyId, table.queryId],
      foreignColumns: [memoryQueries.agencyId, memoryQueries.id],
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.agencyId, table.experimentId],
      foreignColumns: [experiments.agencyId, experiments.id],
    }).onDelete('cascade'),
    index('query_candidates_agency_id_idx').on(table.agencyId),
    index('query_candidates_agency_id_query_id_idx').on(table.agencyId, table.queryId),
    index('query_candidates_agency_id_experiment_id_idx').on(table.agencyId, table.experimentId),
    check('query_candidates_rank_positive', sql`${table.rank} >= 1`),
  ],
)

export const queryCitations = pgTable(
  'query_citations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    agencyId: uuid('agency_id')
      .notNull()
      .references(() => agencies.id, { onDelete: 'cascade' }),
    queryId: uuid('query_id').notNull(),
    experimentId: uuid('experiment_id').notNull(),
    passageId: uuid('passage_id').notNull(),
    answerFindingIndex: integer('answer_finding_index').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [
    unique(tenantUnique('query_citations')).on(table.agencyId, table.id),
    foreignKey({
      columns: [table.agencyId, table.queryId],
      foreignColumns: [memoryQueries.agencyId, memoryQueries.id],
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.agencyId, table.experimentId],
      foreignColumns: [experiments.agencyId, experiments.id],
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.agencyId, table.passageId],
      foreignColumns: [sourcePassages.agencyId, sourcePassages.id],
    }).onDelete('restrict'),
    index('query_citations_agency_id_idx').on(table.agencyId),
    index('query_citations_agency_id_query_id_idx').on(table.agencyId, table.queryId),
    check('query_citations_answer_finding_index_non_negative', sql`${table.answerFindingIndex} >= 0`),
  ],
)
