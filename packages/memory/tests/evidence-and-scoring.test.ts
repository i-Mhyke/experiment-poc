import { describe, expect, it } from 'vitest'

import * as v from 'valibot'

import {
  ExperimentCandidateSchema,
  PassageIdSchema,
} from '@experiment-memory/contracts'

import { validateCandidateEvidence } from '../src/evidence/index'
import {
  excerptOccursInPassage,
  validateExcerpt,
} from '../src/evidence/validate-excerpt'
import {
  extractNumericTokens,
  validateNumbers,
} from '../src/evidence/validate-numbers'
import { scoreCompleteness } from '../src/scoring/completeness'
import { scoreConfidence } from '../src/scoring/confidence'

const passageId = v.parse(PassageIdSchema, '22222222-2222-4222-8222-222222222222')

const passageText =
  'Conversion rate increased from 2.8% to 3.4%, a 21.4% lift, with revenue up $12,500.'

function buildCandidate(
  overrides: Partial<v.InferOutput<typeof ExperimentCandidateSchema>> = {},
): v.InferOutput<typeof ExperimentCandidateSchema> {
  return v.parse(ExperimentCandidateSchema, {
    recordType: 'experiment',
    clientName: 'Acme',
    industry: 'Retail',
    problem: 'Low checkout conversion',
    hypothesis: 'Shorter copy increases conversion',
    intervention: 'Reduced checkout copy',
    variablesChanged: 'Copy length',
    baselineContext: '2.8% conversion',
    duration: '14 days',
    sampleSize: '85,000 visitors',
    reportedResult: 'Conversion increased from 2.8% to 3.4%, a 21.4% lift',
    evidenceType: 'reported',
    metrics: [
      {
        name: 'Conversion rate',
        direction: 'increase',
        baselineValue: '2.8%',
        baselineText: null,
        resultValue: '3.4%',
        resultText: null,
        unit: '%',
        reportedChange: '21.4%',
        evidenceType: 'reported',
        evidence: [
          {
            passageId,
            excerpt: 'Conversion rate increased from 2.8% to 3.4%',
            claimField: 'resultValue',
          },
        ],
      },
    ],
    learningText: 'Concise reassurance reduced hesitation',
    funnelStages: ['revenue'],
    evidence: [
      {
        passageId,
        excerpt: 'Conversion rate increased from 2.8% to 3.4%, a 21.4% lift',
        claimField: 'reportedResult',
      },
    ],
    ...overrides,
  })
}

describe('validateExcerpt', () => {
  it('normalizes whitespace and case before matching', () => {
    expect(
      excerptOccursInPassage(
        'conversion   rate increased\nfrom 2.8% to 3.4%',
        passageText,
      ),
    ).toBe(true)
  })

  it('handles Unicode punctuation variants', () => {
    const unicodePassage = 'Revenue rose 12 500 dollars'
    expect(excerptOccursInPassage('revenue rose 12 500 dollars', unicodePassage)).toBe(true)
  })

  it('rejects false substring matches', () => {
    expect(validateExcerpt('3.4% lift only', passageText, 'reportedResult')).toHaveLength(1)
  })
})

describe('validateNumbers', () => {
  it('extracts percentages, currencies, comma-separated numbers, and decimals', () => {
    expect(
      extractNumericTokens('Conversion increased from 2.8% to 3.4%, revenue up $12,500.50'),
    ).toEqual(expect.arrayContaining(['2.8%', '3.4%', '$12500.50']))
  })

  it('requires every reported number to appear in cited excerpts', () => {
    const issues = validateNumbers('Lift was 21.4% with $12,500 revenue', [
      'Lift was 21.4%',
    ])

    expect(issues).toHaveLength(1)
    expect(issues[0]?.token).toBe('$12500')
  })
})

describe('validateCandidateEvidence', () => {
  it('flags passage ownership violations', () => {
    const result = validateCandidateEvidence(buildCandidate(), [
      {
        passageId: v.parse(PassageIdSchema, '33333333-3333-4333-8333-333333333333'),
        passageText,
      },
    ])

    expect(result.needsReview).toBe(true)
    expect(result.issues.some((issue) => issue.code === 'passage_not_found')).toBe(true)
  })

  it('flags excerpt and numeric mismatches for review', () => {
    const result = validateCandidateEvidence(
      buildCandidate({
        reportedResult: 'Conversion increased from 2.8% to 99.9%',
        evidence: [
          {
            passageId,
            excerpt: 'Conversion rate increased from 2.8% to 3.4%',
            claimField: 'reportedResult',
          },
        ],
      }),
      [{ passageId, passageText }],
    )

    expect(result.needsReview).toBe(true)
    expect(result.issues.some((issue) => issue.code === 'number_not_found')).toBe(true)
  })
})

describe('scoreCompleteness', () => {
  it('calculates seven explicit completeness booleans and presentCount', () => {
    const result = scoreCompleteness(buildCandidate())

    expect(result.flags).toEqual({
      hypothesis: true,
      intervention: true,
      baselineMetric: true,
      resultMetric: true,
      duration: true,
      sampleSize: true,
      learning: true,
    })
    expect(result.presentCount).toBe(7)
  })
})

describe('scoreConfidence', () => {
  it('returns high confidence for direct quantitative evidence with strong completeness', () => {
    const completeness = scoreCompleteness(buildCandidate())
    const result = scoreConfidence(buildCandidate(), completeness)

    expect(result.label).toBe('high')
    expect(result.reasons.length).toBeGreaterThan(0)
  })

  it('returns medium confidence for direct evidence with incomplete method details', () => {
    const candidate = buildCandidate({
      duration: null,
      sampleSize: null,
      reportedResult: 'Conversion improved noticeably',
      metrics: [],
      evidence: [
        {
          passageId,
          excerpt: 'Conversion improved noticeably',
          claimField: 'reportedResult',
        },
      ],
    })
    const completeness = scoreCompleteness(candidate)
    const result = scoreConfidence(candidate, completeness)

    expect(result.label).toBe('medium')
  })

  it('returns low confidence for inferred evidence', () => {
    const candidate = buildCandidate({ evidenceType: 'inferred' })
    const completeness = scoreCompleteness(candidate)
    const result = scoreConfidence(candidate, completeness)

    expect(result.label).toBe('low')
    expect(result.reasons).toContain('Learning appears primarily inferred')
  })
})
