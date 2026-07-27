import * as v from 'valibot'

import { AgencyIdSchema, SourceIdSchema } from './ids'

export const SourceKindSchema = v.picklist(['html_upload', 'url'])
export type SourceKind = v.InferOutput<typeof SourceKindSchema>

export const SourceStatusSchema = v.picklist([
  'received',
  'cleaning',
  'extracting',
  'normalizing',
  'embedding',
  'needs_embedding',
  'ready',
  'failed',
])
export type SourceStatus = v.InferOutput<typeof SourceStatusSchema>

export const FailureCategorySchema = v.picklist([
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
export type FailureCategory = v.InferOutput<typeof FailureCategorySchema>

const MAX_HTML_CHARS = 2_097_152

const HtmlUploadInputSchema = v.object({
  kind: v.literal('html_upload'),
  html: v.pipe(v.string(), v.minLength(1), v.maxLength(MAX_HTML_CHARS)),
})

const UrlInputSchema = v.object({
  kind: v.literal('url'),
  url: v.pipe(v.string(), v.url(), v.regex(/^https?:\/\//)),
})

export const CreateSourceInputSchema = v.variant('kind', [
  HtmlUploadInputSchema,
  UrlInputSchema,
])
export type CreateSourceInput = v.InferOutput<typeof CreateSourceInputSchema>

export const CreateSourceRequestSchema = v.object({
  agencyId: AgencyIdSchema,
  clientName: v.pipe(v.string(), v.minLength(1)),
  title: v.optional(v.pipe(v.string(), v.minLength(1))),
  source: CreateSourceInputSchema,
})
export type CreateSourceRequest = v.InferOutput<typeof CreateSourceRequestSchema>

export const SourceSummarySchema = v.object({
  id: SourceIdSchema,
  agencyId: AgencyIdSchema,
  kind: SourceKindSchema,
  title: v.nullable(v.string()),
  status: SourceStatusSchema,
  createdAt: v.string(),
  updatedAt: v.string(),
})
export type SourceSummary = v.InferOutput<typeof SourceSummarySchema>
