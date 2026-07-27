import { describe, expect, it } from 'vitest'

import type { ExperimentId } from '@experiment-memory/contracts'

import {
  AnswerCitationError,
  validateAnswerCitations,
  type EvidencePacket,
} from './answering'

const exp = (id: string) => id as ExperimentId

const packet: EvidencePacket = {
  question: 'What improved AOV?',
  experiments: [
    {
      experimentId: exp('770e8400-e29b-41d4-a716-446655440001'),
      summary: 'Bundle test',
      problem: 'Low AOV',
      intervention: 'Bundles',
      reportedResult: '+8% AOV',
      evidenceType: 'reported',
      passageIds: [exp('770e8400-e29b-41d4-a716-446655440002')],
    },
  ],
  passages: [
    {
      passageId: exp('770e8400-e29b-41d4-a716-446655440002'),
      excerpt: '+8% AOV',
      locationLabel: 'results',
    },
  ],
}

describe('answering', () => {
  it('accepts citations that are present in the evidence packet', () => {
    const output = validateAnswerCitations(packet, {
      status: 'success',
      summary: 'Bundles lifted AOV.',
      findings: [
        {
          summary: 'Bundle test improved AOV.',
          experimentIds: [exp('770e8400-e29b-41d4-a716-446655440001')],
          passageIds: [exp('770e8400-e29b-41d4-a716-446655440002')],
          evidenceType: 'reported',
        },
      ],
      overallPattern: 'Bundling increases order value.',
      evidenceStrength: 'high',
      evidenceGaps: [],
    })

    expect(output.status).toBe('success')
  })

  it('rejects citations outside the evidence packet', () => {
    expect(() =>
      validateAnswerCitations(packet, {
        status: 'success',
        summary: 'Made up answer.',
        findings: [
          {
            summary: 'Unsupported citation.',
            experimentIds: [exp('770e8400-e29b-41d4-a716-446655440099')],
            passageIds: [exp('770e8400-e29b-41d4-a716-446655440002')],
            evidenceType: 'reported',
          },
        ],
        overallPattern: 'Unsupported.',
        evidenceStrength: 'low',
        evidenceGaps: [],
      }),
    ).toThrow(AnswerCitationError)
  })

  it('allows insufficient evidence without citation validation', () => {
    const output = validateAnswerCitations(packet, {
      status: 'insufficient_evidence',
      summary: 'Not enough evidence.',
      findings: [],
      overallPattern: null,
      evidenceStrength: null,
      evidenceGaps: ['No matching experiments.'],
    })

    expect(output.status).toBe('insufficient_evidence')
  })
})
