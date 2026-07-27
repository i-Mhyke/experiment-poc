import { describe, expect, it } from 'vitest'
import * as v from 'valibot'

import { ExperimentCandidateSchema } from '@experiment-memory/contracts'

import {
  assertPassageIdsBelongToSource,
  batchPassages,
  ExtractionValidationError,
  extractLiteralCandidates,
} from './extraction'

const PASSAGE_ID = '770e8400-e29b-41d4-a716-446655440002'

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
  metrics: [],
  learningText: null,
  funnelStages: [],
  evidence: [{ passageId: PASSAGE_ID, excerpt: '+12% conversion', claimField: 'reportedResult' }],
})

describe('batchPassages', () => {
  it('limits batches to six passages and 14k characters', () => {
    const passages = Array.from({ length: 8 }, (_, index) => ({
      passageId: String(index),
      locationLabel: `p-${index}`,
      passageText: 'x'.repeat(2_000),
    }))

    const batches = batchPassages(passages)
    expect(batches.length).toBeGreaterThan(1)
    expect(batches.every((batch) => batch.length <= 6)).toBe(true)
  })
})

describe('extractLiteralCandidates', () => {
  it('returns schema-valid candidates from the prompt adapter', async () => {
    const prompts: string[] = []
    const result = await extractLiteralCandidates(
      {
        prompt: async (text, options) => {
          prompts.push(text)
          return { data: await v.parseAsync(options.result, [candidate]) }
        },
        systemPrompt: 'extract',
      },
      {
        agencyId: '550e8400-e29b-41d4-a716-446655440000',
        sourceId: '660e8400-e29b-41d4-a716-446655440001',
        clientName: 'Acme',
      },
      [{ passageId: PASSAGE_ID, locationLabel: 'intro:passage-1', passageText: '+12% conversion' }],
    )

    expect(result).toHaveLength(1)
    expect(prompts[0]).toContain('extract')
    expect(prompts[0]).toContain(`Passage ${PASSAGE_ID}`)
  })

  it('repairs invalid output once before failing', async () => {
    let calls = 0
    await expect(
      extractLiteralCandidates(
        {
          prompt: async (_text, options) => {
            calls += 1
            if (calls === 1) {
              throw new Error('invalid schema')
            }
            throw new Error('still invalid')
          },
          systemPrompt: 'extract',
        },
        {
          agencyId: '550e8400-e29b-41d4-a716-446655440000',
          sourceId: '660e8400-e29b-41d4-a716-446655440001',
          clientName: 'Acme',
        },
        [{ passageId: PASSAGE_ID, locationLabel: 'intro:passage-1', passageText: 'text' }],
      ),
    ).rejects.toBeInstanceOf(ExtractionValidationError)

    expect(calls).toBe(2)
  })
})

describe('assertPassageIdsBelongToSource', () => {
  it('rejects unknown passage IDs', () => {
    expect(() =>
      assertPassageIdsBelongToSource(
        [{ passageId: PASSAGE_ID, locationLabel: null, passageText: 'text' }],
        [
          {
            ...candidate,
            evidence: [
              {
                passageId: '880e8400-e29b-41d4-a716-446655440003',
                excerpt: 'text',
                claimField: 'reportedResult',
              },
            ],
          },
        ],
      ),
    ).toThrow(ExtractionValidationError)
  })
})
