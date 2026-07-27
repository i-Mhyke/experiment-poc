import * as v from 'valibot'

import {
  ExperimentIdSchema,
  PassageIdSchema,
  SourceIdSchema,
} from './ids'

export const RecordTypeSchema = v.picklist([
  'experiment',
  'intervention',
  'observation',
  'strategy',
])
export type RecordType = v.InferOutput<typeof RecordTypeSchema>

export const EvidenceTypeSchema = v.picklist([
  'reported',
  'derived',
  'inferred',
])
export type EvidenceType = v.InferOutput<typeof EvidenceTypeSchema>

export const ConfidenceLabelSchema = v.picklist(['high', 'medium', 'low'])
export type ConfidenceLabel = v.InferOutput<typeof ConfidenceLabelSchema>

export const ExperimentStatusSchema = v.picklist([
  'ready',
  'needs_review',
  'rejected',
])
export type ExperimentStatus = v.InferOutput<typeof ExperimentStatusSchema>

export const ConceptTypeSchema = v.picklist([
  'problem',
  'intervention',
  'metric',
  'funnel_stage',
  'channel',
  'industry',
  'variable',
  'tag',
])
export type ConceptType = v.InferOutput<typeof ConceptTypeSchema>

export const ConceptRelationSchema = v.picklist([
  'addresses',
  'uses',
  'affects',
  'targets',
  'belongs_to',
  'tagged_with',
])
export type ConceptRelation = v.InferOutput<typeof ConceptRelationSchema>

export const LearningRelationSchema = v.picklist(['reports', 'generates'])
export type LearningRelation = v.InferOutput<typeof LearningRelationSchema>

export const FunnelStageSchema = v.picklist([
  'awareness',
  'acquisition',
  'activation',
  'revenue',
  'retention',
  'referral',
])
export type FunnelStage = v.InferOutput<typeof FunnelStageSchema>

export const MetricDirectionSchema = v.picklist([
  'increase',
  'decrease',
  'neutral',
  'unknown',
])
export type MetricDirection = v.InferOutput<typeof MetricDirectionSchema>

export const EvidenceAnchorSchema = v.object({
  passageId: PassageIdSchema,
  excerpt: v.pipe(v.string(), v.minLength(1)),
  claimField: v.pipe(v.string(), v.minLength(1)),
})
export type EvidenceAnchor = v.InferOutput<typeof EvidenceAnchorSchema>

export const MetricObservationSchema = v.object({
  name: v.pipe(v.string(), v.minLength(1)),
  direction: MetricDirectionSchema,
  baselineValue: v.nullable(v.string()),
  baselineText: v.nullable(v.string()),
  resultValue: v.nullable(v.string()),
  resultText: v.nullable(v.string()),
  unit: v.nullable(v.string()),
  reportedChange: v.nullable(v.string()),
  evidenceType: EvidenceTypeSchema,
  evidence: v.array(EvidenceAnchorSchema),
})
export type MetricObservation = v.InferOutput<typeof MetricObservationSchema>

export const CompletenessFlagsSchema = v.object({
  hypothesis: v.boolean(),
  intervention: v.boolean(),
  baselineMetric: v.boolean(),
  resultMetric: v.boolean(),
  duration: v.boolean(),
  sampleSize: v.boolean(),
  learning: v.boolean(),
})
export type CompletenessFlags = v.InferOutput<typeof CompletenessFlagsSchema>

export const ExperimentCandidateSchema = v.object({
  recordType: RecordTypeSchema,
  clientName: v.nullable(v.string()),
  industry: v.nullable(v.string()),
  problem: v.nullable(v.string()),
  hypothesis: v.nullable(v.string()),
  intervention: v.nullable(v.string()),
  variablesChanged: v.nullable(v.string()),
  baselineContext: v.nullable(v.string()),
  duration: v.nullable(v.string()),
  sampleSize: v.nullable(v.string()),
  reportedResult: v.nullable(v.string()),
  evidenceType: EvidenceTypeSchema,
  metrics: v.array(MetricObservationSchema),
  learningText: v.nullable(v.string()),
  funnelStages: v.array(FunnelStageSchema),
  evidence: v.array(EvidenceAnchorSchema),
})
export type ExperimentCandidate = v.InferOutput<typeof ExperimentCandidateSchema>

export const NormalizedExperimentSchema = v.object({
  id: ExperimentIdSchema,
  sourceId: SourceIdSchema,
  recordType: RecordTypeSchema,
  problem: v.nullable(v.string()),
  hypothesis: v.nullable(v.string()),
  intervention: v.nullable(v.string()),
  variablesChanged: v.nullable(v.string()),
  baselineContext: v.nullable(v.string()),
  duration: v.nullable(v.string()),
  sampleSize: v.nullable(v.string()),
  reportedResult: v.nullable(v.string()),
  evidenceType: EvidenceTypeSchema,
  status: ExperimentStatusSchema,
  completenessFlags: CompletenessFlagsSchema,
  completenessScore: v.pipe(v.number(), v.minValue(0), v.maxValue(7)),
  confidenceLabel: ConfidenceLabelSchema,
  confidenceReasons: v.array(v.string()),
})
export type NormalizedExperiment = v.InferOutput<typeof NormalizedExperimentSchema>
