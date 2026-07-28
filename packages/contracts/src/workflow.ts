import * as v from 'valibot'

import { AgencyIdSchema, ExperimentIdSchema, IngestionRunIdSchema, SourceIdSchema } from './ids'
import { FailureCategorySchema } from './source'

export const IngestSourceInputSchema = v.object({
  agencyId: AgencyIdSchema,
  sourceId: SourceIdSchema,
})
export type IngestSourceInput = v.InferOutput<typeof IngestSourceInputSchema>

const ingestSourceCountsFields = {
  sourceId: SourceIdSchema,
  ingestionRunId: IngestionRunIdSchema,
  passageCount: v.pipe(v.number(), v.minValue(0)),
  candidateCount: v.pipe(v.number(), v.minValue(0)),
  experimentCount: v.pipe(v.number(), v.minValue(0)),
  experimentIds: v.array(ExperimentIdSchema),
} as const

export const IngestSourceReadyOutputSchema = v.object({
  status: v.literal('ready'),
  ...ingestSourceCountsFields,
})
export type IngestSourceReadyOutput = v.InferOutput<typeof IngestSourceReadyOutputSchema>

export const IngestSourceNeedsEmbeddingOutputSchema = v.object({
  status: v.literal('needs_embedding'),
  ...ingestSourceCountsFields,
})
export type IngestSourceNeedsEmbeddingOutput = v.InferOutput<
  typeof IngestSourceNeedsEmbeddingOutputSchema
>

export const IngestSourceFailedOutputSchema = v.object({
  status: v.literal('failed'),
  sourceId: SourceIdSchema,
  ingestionRunId: IngestionRunIdSchema,
  failureCategory: FailureCategorySchema,
  message: v.pipe(v.string(), v.minLength(1)),
  retryable: v.boolean(),
})
export type IngestSourceFailedOutput = v.InferOutput<typeof IngestSourceFailedOutputSchema>

export const IngestSourceOutputSchema = v.variant('status', [
  IngestSourceReadyOutputSchema,
  IngestSourceNeedsEmbeddingOutputSchema,
  IngestSourceFailedOutputSchema,
])
export type IngestSourceOutput = v.InferOutput<typeof IngestSourceOutputSchema>

export const ReembedSourceInputSchema = v.object({
  agencyId: AgencyIdSchema,
  sourceId: SourceIdSchema,
})
export type ReembedSourceInput = v.InferOutput<typeof ReembedSourceInputSchema>

export const ReembedSourceReadyOutputSchema = v.object({
  status: v.literal('ready'),
  sourceId: SourceIdSchema,
  embeddedPassageCount: v.pipe(v.number(), v.minValue(0)),
  embeddedExperimentCount: v.pipe(v.number(), v.minValue(0)),
})
export type ReembedSourceReadyOutput = v.InferOutput<typeof ReembedSourceReadyOutputSchema>

export const ReembedSourceNeedsEmbeddingOutputSchema = v.object({
  status: v.literal('needs_embedding'),
  sourceId: SourceIdSchema,
  embeddedPassageCount: v.pipe(v.number(), v.minValue(0)),
  embeddedExperimentCount: v.pipe(v.number(), v.minValue(0)),
  failureCategory: FailureCategorySchema,
  message: v.pipe(v.string(), v.minLength(1)),
})
export type ReembedSourceNeedsEmbeddingOutput = v.InferOutput<
  typeof ReembedSourceNeedsEmbeddingOutputSchema
>

export const ReembedSourceFailedOutputSchema = v.object({
  status: v.literal('failed'),
  sourceId: SourceIdSchema,
  failureCategory: FailureCategorySchema,
  message: v.pipe(v.string(), v.minLength(1)),
  retryable: v.boolean(),
})
export type ReembedSourceFailedOutput = v.InferOutput<typeof ReembedSourceFailedOutputSchema>

export const ReembedSourceOutputSchema = v.variant('status', [
  ReembedSourceReadyOutputSchema,
  ReembedSourceNeedsEmbeddingOutputSchema,
  ReembedSourceFailedOutputSchema,
])
export type ReembedSourceOutput = v.InferOutput<typeof ReembedSourceOutputSchema>

export const AskMemoryInputSchema = v.object({
  agencyId: AgencyIdSchema,
  question: v.pipe(v.string(), v.minLength(1)),
})
export type AskMemoryInput = v.InferOutput<typeof AskMemoryInputSchema>
