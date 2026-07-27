import * as v from 'valibot'

export const AgencyIdSchema = v.pipe(
  v.string(),
  v.uuid(),
  v.brand('AgencyId'),
)
export type AgencyId = v.InferOutput<typeof AgencyIdSchema>

export const SourceIdSchema = v.pipe(
  v.string(),
  v.uuid(),
  v.brand('SourceId'),
)
export type SourceId = v.InferOutput<typeof SourceIdSchema>

export const ExperimentIdSchema = v.pipe(
  v.string(),
  v.uuid(),
  v.brand('ExperimentId'),
)
export type ExperimentId = v.InferOutput<typeof ExperimentIdSchema>

export const PassageIdSchema = v.pipe(
  v.string(),
  v.uuid(),
  v.brand('PassageId'),
)
export type PassageId = v.InferOutput<typeof PassageIdSchema>

export const ClientIdSchema = v.pipe(
  v.string(),
  v.uuid(),
  v.brand('ClientId'),
)
export type ClientId = v.InferOutput<typeof ClientIdSchema>

export const ConceptIdSchema = v.pipe(
  v.string(),
  v.uuid(),
  v.brand('ConceptId'),
)
export type ConceptId = v.InferOutput<typeof ConceptIdSchema>

export const LearningIdSchema = v.pipe(
  v.string(),
  v.uuid(),
  v.brand('LearningId'),
)
export type LearningId = v.InferOutput<typeof LearningIdSchema>

export const QueryIdSchema = v.pipe(
  v.string(),
  v.uuid(),
  v.brand('QueryId'),
)
export type QueryId = v.InferOutput<typeof QueryIdSchema>

export const IngestionRunIdSchema = v.pipe(
  v.string(),
  v.uuid(),
  v.brand('IngestionRunId'),
)
export type IngestionRunId = v.InferOutput<typeof IngestionRunIdSchema>
