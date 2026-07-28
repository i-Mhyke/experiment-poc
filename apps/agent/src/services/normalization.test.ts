import { describe, expect, it } from 'vitest'

import { ExperimentCandidateSchema } from '@experiment-memory/contracts'
import * as v from 'valibot'

import {
  collapseDuplicateCandidates,
  normalizeCandidates,
  resolveTaxonomyAliases,
  scoreAndValidateCandidate,
} from './normalization'

const PASSAGE_ID = '770e8400-e29b-41d4-a716-446655440002'

const baseCandidate = v.parse(ExperimentCandidateSchema, {
  recordType: 'experiment',
  clientName: 'Acme',
  industry: null,
  problem: 'Low checkout completion',
  hypothesis: 'Shorter forms convert better',
  intervention: 'Shortened checkout form',
  variablesChanged: null,
  baselineContext: null,
  duration: '14 days',
  sampleSize: '10,000',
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
      evidence: [{ passageId: PASSAGE_ID, excerpt: '+12% conversion', claimField: 'reportedResult' }],
    },
  ],
  learningText: 'Shorter forms help mobile users.',
  funnelStages: [],
  evidence: [{ passageId: PASSAGE_ID, excerpt: '+12% conversion', claimField: 'reportedResult' }],
})

describe('resolveTaxonomyAliases', () => {
  it('maps metric aliases to canonical names', () => {
    const resolved = resolveTaxonomyAliases({
      ...baseCandidate,
      metrics: [{ ...baseCandidate.metrics[0]!, name: 'conversion rate' }],
    })

    expect(resolved.metrics[0]?.name).toBe('cvr')
  })
})

describe('collapseDuplicateCandidates', () => {
  it('collapses duplicate fingerprints', () => {
    const collapsed = collapseDuplicateCandidates([baseCandidate, baseCandidate])
    expect(collapsed).toHaveLength(1)
  })
})

describe('scoreAndValidateCandidate', () => {
  it('rejects evidence mismatch instead of persisting it', () => {
    const scored = scoreAndValidateCandidate(
      {
        ...baseCandidate,
        evidence: [{ passageId: PASSAGE_ID, excerpt: 'not in passage', claimField: 'reportedResult' }],
      },
      [{ passageId: PASSAGE_ID, locationLabel: null, passageText: '+12% conversion' }],
    )

    expect(scored.status).toBe('rejected')
  })
})

describe('normalizeCandidates', () => {
  it('passes unresolved concepts to the model session', async () => {
    const prompts: string[] = []
    const normalized = await normalizeCandidates(
      {
        prompt: async (text) => {
          prompts.push(text)
          return { data: [baseCandidate] }
        },
        systemPrompt: 'normalize',
      },
      {
        agencyId: '550e8400-e29b-41d4-a716-446655440000',
        sourceId: '660e8400-e29b-41d4-a716-446655440001',
        clientName: 'Acme',
      },
      [
        {
          ...baseCandidate,
          metrics: [{ ...baseCandidate.metrics[0]!, name: 'checkout completion rate' }],
        },
      ],
      [{ passageId: PASSAGE_ID, locationLabel: null, passageText: '+12% conversion' }],
    )

    expect(prompts.length).toBe(1)
    expect(normalized[0]?.status).toBe('ready')
  })
})
