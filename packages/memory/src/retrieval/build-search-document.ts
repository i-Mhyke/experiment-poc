import type { NormalizedExperiment } from '@experiment-memory/contracts'

export type SearchDocumentInput = Pick<
  NormalizedExperiment,
  | 'problem'
  | 'hypothesis'
  | 'intervention'
  | 'variablesChanged'
  | 'baselineContext'
  | 'duration'
  | 'sampleSize'
  | 'reportedResult'
> & {
  clientName?: string | null
  industry?: string | null
  learningText?: string | null
  metricNames?: string[]
}

export function buildSearchDocument(input: SearchDocumentInput): string {
  const parts = [
    input.clientName,
    input.industry,
    input.problem,
    input.hypothesis,
    input.intervention,
    input.variablesChanged,
    input.baselineContext,
    input.duration,
    input.sampleSize,
    input.reportedResult,
    input.learningText,
    ...(input.metricNames ?? []),
  ]

  return parts
    .filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
    .join('\n')
    .trim()
}
