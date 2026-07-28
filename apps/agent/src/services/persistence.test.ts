import { describe, expect, it } from 'vitest'
import * as v from 'valibot'

import { ExperimentCandidateSchema, PassageIdSchema } from '@experiment-memory/contracts'

import { assertPassageIdsBelongToSource } from './extraction'
import { scoreAndValidateCandidate } from './normalization'

const PASSAGE_ID = v.parse(PassageIdSchema, '880e8400-e29b-41d4-a716-446655440011')

const candidate = v.parse(ExperimentCandidateSchema, {
  recordType: 'experiment',
  clientName: 'Acme',
  industry: null,
  problem: 'Low checkout completion',
  hypothesis: null,
  intervention: 'Shortened checkout form',
  variablesChanged: null,
  baselineContext: null,
  duration: null,
  sampleSize: null,
  reportedResult: '+12% conversion',
  evidenceType: 'reported',
  metrics: [
    {
      name: 'conversion rate',
      direction: 'increase',
      baselineValue: '2.1%',
      baselineText: null,
      resultValue: '2.35%',
      resultText: null,
      unit: '%',
      reportedChange: '+12%',
      evidenceType: 'reported',
      evidence: [
        {
          passageId: PASSAGE_ID,
          excerpt: '+12% conversion',
          claimField: 'resultValue',
        },
      ],
    },
  ],
  learningText: null,
  funnelStages: [],
  evidence: [{ passageId: PASSAGE_ID, excerpt: '+12% conversion', claimField: 'reportedResult' }],
})

describe('passage UUID ingest path', () => {
  it('keeps UUID passage IDs through validation without ordinal remapping', () => {
    const passages = [
      {
        passageId: PASSAGE_ID,
        locationLabel: 'intro:passage-1',
        passageText: 'Conversion increased +12% conversion after shortening checkout.',
      },
    ]

    expect(() => assertPassageIdsBelongToSource(passages, [candidate])).not.toThrow()

    const normalized = scoreAndValidateCandidate(candidate, passages)
    expect(normalized.status).toBe('ready')
    expect(normalized.evidence[0]?.passageId).toBe(PASSAGE_ID)
    expect(normalized.metrics[0]?.evidence[0]?.passageId).toBe(PASSAGE_ID)
  })

  it('rejects candidates whose excerpts are not grounded in passages', () => {
    const normalized = scoreAndValidateCandidate(candidate, [
      {
        passageId: PASSAGE_ID,
        locationLabel: 'intro:passage-1',
        passageText: 'Unrelated passage text without the metric.',
      },
    ])

    expect(normalized.status).toBe('rejected')
  })
})
