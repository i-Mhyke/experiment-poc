import * as v from 'valibot'

import { ConfidenceLabelSchema, EvidenceTypeSchema } from './experiment'
import { ExperimentIdSchema, PassageIdSchema } from './ids'

export const AnswerFindingSchema = v.object({
  summary: v.pipe(v.string(), v.minLength(1)),
  experimentIds: v.pipe(
    v.array(ExperimentIdSchema),
    v.minLength(1),
  ),
  passageIds: v.pipe(
    v.array(PassageIdSchema),
    v.minLength(1),
  ),
  evidenceType: EvidenceTypeSchema,
})
export type AnswerFinding = v.InferOutput<typeof AnswerFindingSchema>

export const AskMemorySuccessOutputSchema = v.object({
  status: v.literal('success'),
  summary: v.pipe(v.string(), v.minLength(1)),
  findings: v.pipe(v.array(AnswerFindingSchema), v.minLength(1)),
  overallPattern: v.pipe(v.string(), v.minLength(1)),
  evidenceStrength: ConfidenceLabelSchema,
  evidenceGaps: v.array(v.string()),
})
export type AskMemorySuccessOutput = v.InferOutput<
  typeof AskMemorySuccessOutputSchema
>

export const AskMemoryInsufficientOutputSchema = v.object({
  status: v.literal('insufficient_evidence'),
  summary: v.pipe(v.string(), v.minLength(1)),
  findings: v.array(AnswerFindingSchema),
  overallPattern: v.nullable(v.string()),
  evidenceStrength: v.nullable(ConfidenceLabelSchema),
  evidenceGaps: v.pipe(v.array(v.string()), v.minLength(1)),
})
export type AskMemoryInsufficientOutput = v.InferOutput<
  typeof AskMemoryInsufficientOutputSchema
>

export const AskMemoryOutputSchema = v.variant('status', [
  AskMemorySuccessOutputSchema,
  AskMemoryInsufficientOutputSchema,
])
export type AskMemoryOutput = v.InferOutput<typeof AskMemoryOutputSchema>

export const RetrievalWeightsSchema = v.object({
  semantic: v.literal(0.5),
  fullText: v.literal(0.3),
  taxonomyGraph: v.literal(0.2),
})
export type RetrievalWeights = v.InferOutput<typeof RetrievalWeightsSchema>

export const RETRIEVAL_WEIGHTS: RetrievalWeights = {
  semantic: 0.5,
  fullText: 0.3,
  taxonomyGraph: 0.2,
}

export const CandidateScoreSchema = v.object({
  experimentId: ExperimentIdSchema,
  semanticScore: v.number(),
  fullTextScore: v.number(),
  taxonomyGraphScore: v.number(),
  finalScore: v.number(),
  rank: v.pipe(v.number(), v.minValue(1)),
  retrievalReason: v.pipe(v.string(), v.minLength(1)),
})
export type CandidateScore = v.InferOutput<typeof CandidateScoreSchema>
