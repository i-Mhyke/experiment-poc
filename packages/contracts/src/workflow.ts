import * as v from 'valibot'

import { AgencyIdSchema, SourceIdSchema } from './ids'

export const IngestSourceInputSchema = v.object({
  agencyId: AgencyIdSchema,
  sourceId: SourceIdSchema,
})
export type IngestSourceInput = v.InferOutput<typeof IngestSourceInputSchema>

export const ReembedSourceInputSchema = v.object({
  agencyId: AgencyIdSchema,
  sourceId: SourceIdSchema,
})
export type ReembedSourceInput = v.InferOutput<typeof ReembedSourceInputSchema>

export const AskMemoryInputSchema = v.object({
  agencyId: AgencyIdSchema,
  question: v.pipe(v.string(), v.minLength(1)),
})
export type AskMemoryInput = v.InferOutput<typeof AskMemoryInputSchema>
