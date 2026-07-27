import { describe, expect, it } from 'vitest'

import {
  buildEvaluationReport,
  calculateCitationPrecision,
  calculateRequiredFieldRecall,
} from './evaluate'

describe('evaluate', () => {
  it('calculates required field recall', () => {
    expect(
      calculateRequiredFieldRecall([
        { field: 'hypothesis', required: true, supported: true },
        { field: 'duration', required: true, supported: false },
        { field: 'learning', required: false, supported: true },
      ]),
    ).toBe(0.5)
  })

  it('handles missing predictions as zero precision', () => {
    expect(calculateCitationPrecision([])).toBe(1)
  })

  it('flags duplicate or invalid citations in the report', () => {
    const report = buildEvaluationReport({
      agencyId: 'agency-a',
      facts: [
        { field: 'hypothesis', required: true, supported: true },
        { field: 'intervention', required: true, supported: true },
      ],
      citations: [
        {
          agencyId: 'agency-b',
          experimentId: 'exp-1',
          passageId: 'pass-1',
          allowedExperimentIds: ['exp-1'],
          allowedPassageIds: ['pass-1'],
        },
        {
          agencyId: 'agency-a',
          experimentId: 'exp-2',
          passageId: 'pass-9',
          allowedExperimentIds: ['exp-1'],
          allowedPassageIds: ['pass-1'],
        },
      ],
      questions: [
        { answerable: true, rejectedInsufficientEvidence: false },
        { answerable: false, rejectedInsufficientEvidence: true },
      ],
    })

    expect(report.extraction.agencyLeakCount).toBe(1)
    expect(report.retrieval.citationPrecision).toBe(0.5)
    expect(report.retrieval.unanswerableQuestionRejection).toBe(1)
  })
})
