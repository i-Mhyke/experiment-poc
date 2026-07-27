import type {
  ConfidenceLabel,
  ExperimentCandidate,
} from '@experiment-memory/contracts'

import type { CompletenessScore } from './completeness'
import { extractNumericTokens } from '../evidence/validate-numbers'

export type ConfidenceScore = {
  label: ConfidenceLabel
  reasons: string[]
}

function hasText(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0
}

function hasQuantitativeOutcome(candidate: ExperimentCandidate): boolean {
  if (candidate.reportedResult && extractNumericTokens(candidate.reportedResult).length > 0) {
    return true
  }

  return candidate.metrics.some(
    (metric) =>
      extractNumericTokens(metric.resultValue ?? '').length > 0 ||
      extractNumericTokens(metric.resultText ?? '').length > 0 ||
      extractNumericTokens(metric.reportedChange ?? '').length > 0,
  )
}

export function scoreConfidence(
  candidate: ExperimentCandidate,
  completeness: CompletenessScore,
): ConfidenceScore {
  const reasons: string[] = []
  const directEvidence = candidate.evidenceType === 'reported'
  const clearIntervention = hasText(candidate.intervention)
  const clearOutcome = hasText(candidate.reportedResult)
  const quantitativeOutcome = hasQuantitativeOutcome(candidate)

  if (!directEvidence) {
    reasons.push('Evidence is not directly reported in the source')
  }

  if (!clearIntervention) {
    reasons.push('Intervention is missing or unclear')
  }

  if (!clearOutcome) {
    reasons.push('Outcome is missing or unclear')
  }

  if (!quantitativeOutcome) {
    reasons.push('Outcome is not quantitative')
  }

  if (completeness.presentCount < 5) {
    reasons.push('Fewer than five completeness fields are present')
  }

  if (candidate.evidenceType === 'inferred') {
    reasons.push('Learning appears primarily inferred')
    return {
      label: 'low',
      reasons,
    }
  }

  if (
    directEvidence &&
    clearIntervention &&
    quantitativeOutcome &&
    completeness.presentCount >= 5
  ) {
    return {
      label: 'high',
      reasons: ['Direct evidence with quantitative outcome and strong completeness'],
    }
  }

  if (directEvidence && clearIntervention && clearOutcome) {
    return {
      label: 'medium',
      reasons: ['Direct evidence with intervention and outcome but incomplete method details'],
    }
  }

  return {
    label: 'low',
    reasons,
  }
}
