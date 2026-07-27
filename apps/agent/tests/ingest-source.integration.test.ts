import { describe, expect, it } from 'vitest'

import { createFixtureEmbeddingClient, createFixturePrompt } from './fixtures/model'
import { ExperimentCandidateSchema } from '@experiment-memory/contracts'
import * as v from 'valibot'

describe('ingest workflow fixtures', () => {
  it('records prompts and returns schema-valid fixture responses', async () => {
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
      evidence: [{ passageId: '770e8400-e29b-41d4-a716-446655440002', excerpt: '+12% conversion', claimField: 'reportedResult' }],
    })

    const prompt = createFixturePrompt([() => [candidate]])
    const response = await prompt('extract candidates', {
      result: v.array(ExperimentCandidateSchema),
    })

    expect(prompt.prompts).toEqual(['extract candidates'])
    expect(response.data).toHaveLength(1)

    const embeddings = createFixtureEmbeddingClient()
    await embeddings.embed(['passage'])
    expect(embeddings.calls).toEqual([['passage']])
  })
})
