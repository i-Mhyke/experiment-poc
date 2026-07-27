import type {
  CompletenessFlags,
  ExperimentCandidate,
} from '@experiment-memory/contracts'

export type CompletenessScore = {
  flags: CompletenessFlags
  presentCount: number
}

function hasText(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0
}

export function scoreCompleteness(candidate: ExperimentCandidate): CompletenessScore {
  const baselineMetric = candidate.metrics.some(
    (metric) => hasText(metric.baselineValue) || hasText(metric.baselineText),
  )
  const resultMetric = candidate.metrics.some(
    (metric) => hasText(metric.resultValue) || hasText(metric.resultText),
  )

  const flags: CompletenessFlags = {
    hypothesis: hasText(candidate.hypothesis),
    intervention: hasText(candidate.intervention),
    baselineMetric,
    resultMetric,
    duration: hasText(candidate.duration),
    sampleSize: hasText(candidate.sampleSize),
    learning: hasText(candidate.learningText),
  }

  const presentCount = Object.values(flags).filter(Boolean).length

  return {
    flags,
    presentCount,
  }
}
