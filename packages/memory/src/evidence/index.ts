import type { ExperimentCandidate } from '@experiment-memory/contracts'

import { validateExcerpt } from './validate-excerpt'
import { validateNumbers } from './validate-numbers'

export type PassageLookup = {
  passageId: string
  passageText: string
}

export type EvidenceValidationIssue = {
  code:
    | 'passage_not_found'
    | 'excerpt_not_found'
    | 'number_not_found'
  message: string
  field?: string
  passageId?: string
  token?: string
}

export type EvidenceValidationResult = {
  issues: EvidenceValidationIssue[]
  needsReview: boolean
}

export function validateCandidateEvidence(
  candidate: ExperimentCandidate,
  passages: PassageLookup[],
): EvidenceValidationResult {
  const passageMap = new Map(passages.map((passage) => [passage.passageId, passage]))
  const issues: EvidenceValidationIssue[] = []

  for (const anchor of candidate.evidence) {
    const passage = passageMap.get(anchor.passageId)
    if (!passage) {
      issues.push({
        code: 'passage_not_found',
        message: `Passage ${anchor.passageId} does not belong to the source`,
        field: anchor.claimField,
        passageId: anchor.passageId,
      })
      continue
    }

    issues.push(
      ...validateExcerpt(
        anchor.excerpt,
        passage.passageText,
        anchor.claimField,
        anchor.passageId,
      ),
    )
  }

  for (const metric of candidate.metrics) {
    for (const anchor of metric.evidence) {
      const passage = passageMap.get(anchor.passageId)
      if (!passage) {
        issues.push({
          code: 'passage_not_found',
          message: `Passage ${anchor.passageId} does not belong to the source`,
          field: anchor.claimField,
          passageId: anchor.passageId,
        })
        continue
      }

      issues.push(
        ...validateExcerpt(
          anchor.excerpt,
          passage.passageText,
          anchor.claimField,
          anchor.passageId,
        ),
      )
    }
  }

  const citedExcerpts = [
    ...candidate.evidence.map((anchor) => anchor.excerpt),
    ...candidate.metrics.flatMap((metric) => metric.evidence.map((anchor) => anchor.excerpt)),
  ]

  if (candidate.reportedResult) {
    issues.push(
      ...validateNumbers(candidate.reportedResult, citedExcerpts).map((issue) => ({
        code: 'number_not_found' as const,
        message: issue.message,
        token: issue.token,
      })),
    )
  }

  const needsReview = issues.some(
    (issue) =>
      issue.code === 'passage_not_found' ||
      issue.code === 'excerpt_not_found' ||
      issue.code === 'number_not_found',
  )

  return {
    issues,
    needsReview,
  }
}

export { validateExcerpt, excerptOccursInPassage } from './validate-excerpt'
export {
  extractNumericTokens,
  normalizeNumericToken,
  validateNumbers,
} from './validate-numbers'
