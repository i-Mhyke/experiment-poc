import {
  pgEnum,
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  unique,
  index,
  foreignKey,
  check,
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import { vector } from 'drizzle-orm/pg-core'

import { agencies } from './agencies'
import { tenantUnique, tsvector } from './helpers'

export const sourceKindEnum = pgEnum('source_kind', ['html_upload', 'url'])

export const sourceStatusEnum = pgEnum('source_status', [
  'received',
  'cleaning',
  'extracting',
  'normalizing',
  'embedding',
  'needs_embedding',
  'ready',
  'failed',
])

export const failureCategoryEnum = pgEnum('failure_category', [
  'invalid_input',
  'source_unavailable',
  'source_too_large',
  'unsupported_content',
  'invalid_output',
  'evidence_mismatch',
  'embedding_failed',
  'database_failed',
  'agency_scope_violation',
  'insufficient_evidence',
  'workflow_interrupted',
  'unknown',
])

export const ingestionRunStatusEnum = pgEnum('ingestion_run_status', [
  'running',
  'completed',
  'failed',
])

export const clients = pgTable(
  'clients',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    agencyId: uuid('agency_id')
      .notNull()
      .references(() => agencies.id, { onDelete: 'cascade' }),
    canonicalName: text('canonical_name').notNull(),
    displayName: text('display_name').notNull(),
    industry: text('industry'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [
    unique(tenantUnique('clients')).on(table.agencyId, table.id),
    unique('clients_agency_id_canonical_name_unique').on(table.agencyId, table.canonicalName),
    index('clients_agency_id_idx').on(table.agencyId),
  ],
)

export const sources = pgTable(
  'sources',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    agencyId: uuid('agency_id')
      .notNull()
      .references(() => agencies.id, { onDelete: 'cascade' }),
    clientId: uuid('client_id').notNull(),
    kind: sourceKindEnum('kind').notNull(),
    sourceType: text('source_type').notNull(),
    title: text('title'),
    originalUrl: text('original_url'),
    originalFilename: text('original_filename'),
    rawHtml: text('raw_html').notNull().default(''),
    cleanedText: text('cleaned_text'),
    contentHash: text('content_hash').notNull(),
    retrievedAt: timestamp('retrieved_at', { withTimezone: true, mode: 'string' }),
    httpStatus: integer('http_status'),
    contentType: text('content_type'),
    status: sourceStatusEnum('status').notNull().default('received'),
    errorCategory: failureCategoryEnum('error_category'),
    errorDetail: text('error_detail'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [
    unique(tenantUnique('sources')).on(table.agencyId, table.id),
    foreignKey({
      columns: [table.agencyId, table.clientId],
      foreignColumns: [clients.agencyId, clients.id],
    }).onDelete('restrict'),
    index('sources_agency_id_idx').on(table.agencyId),
    index('sources_agency_id_client_id_idx').on(table.agencyId, table.clientId),
    index('sources_agency_id_status_updated_at_idx').on(
      table.agencyId,
      table.status,
      table.updatedAt,
    ),
  ],
)

export const sourcePassages = pgTable(
  'source_passages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    agencyId: uuid('agency_id')
      .notNull()
      .references(() => agencies.id, { onDelete: 'cascade' }),
    sourceId: uuid('source_id').notNull(),
    ordinal: integer('ordinal').notNull(),
    headingPath: text('heading_path'),
    locationLabel: text('location_label'),
    passageText: text('passage_text').notNull(),
    contentHash: text('content_hash').notNull(),
    searchVector: tsvector('search_vector'),
    embedding: vector('embedding', { dimensions: 1536 }),
    embeddingModel: text('embedding_model'),
    embeddingDimensions: integer('embedding_dimensions'),
    embeddingVersion: text('embedding_version'),
    embeddedAt: timestamp('embedded_at', { withTimezone: true, mode: 'string' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [
    unique(tenantUnique('source_passages')).on(table.agencyId, table.id),
    unique('source_passages_agency_id_source_id_ordinal_unique').on(
      table.agencyId,
      table.sourceId,
      table.ordinal,
    ),
    foreignKey({
      columns: [table.agencyId, table.sourceId],
      foreignColumns: [sources.agencyId, sources.id],
    }).onDelete('cascade'),
    index('source_passages_agency_id_idx').on(table.agencyId),
    index('source_passages_agency_id_source_id_idx').on(table.agencyId, table.sourceId),
    check('source_passages_ordinal_non_negative', sql`${table.ordinal} >= 0`),
  ],
)

export const ingestionRuns = pgTable(
  'ingestion_runs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    agencyId: uuid('agency_id')
      .notNull()
      .references(() => agencies.id, { onDelete: 'cascade' }),
    sourceId: uuid('source_id').notNull(),
    flueRunId: text('flue_run_id').notNull(),
    status: ingestionRunStatusEnum('status').notNull().default('running'),
    currentStage: text('current_stage'),
    model: text('model'),
    promptVersion: text('prompt_version'),
    schemaVersion: text('schema_version'),
    embeddingVersion: text('embedding_version'),
    inputCount: integer('input_count'),
    outputCount: integer('output_count'),
    errorCategory: failureCategoryEnum('error_category'),
    errorDetail: text('error_detail'),
    startedAt: timestamp('started_at', { withTimezone: true, mode: 'string' }).notNull(),
    finishedAt: timestamp('finished_at', { withTimezone: true, mode: 'string' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (table) => [
    unique(tenantUnique('ingestion_runs')).on(table.agencyId, table.id),
    foreignKey({
      columns: [table.agencyId, table.sourceId],
      foreignColumns: [sources.agencyId, sources.id],
    }).onDelete('cascade'),
    index('ingestion_runs_agency_id_idx').on(table.agencyId),
    index('ingestion_runs_agency_id_source_id_idx').on(table.agencyId, table.sourceId),
    check('ingestion_runs_input_count_non_negative', sql`${table.inputCount} IS NULL OR ${table.inputCount} >= 0`),
    check('ingestion_runs_output_count_non_negative', sql`${table.outputCount} IS NULL OR ${table.outputCount} >= 0`),
  ],
)
