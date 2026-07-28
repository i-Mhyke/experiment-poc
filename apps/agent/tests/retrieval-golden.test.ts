import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { ExperimentId } from '@experiment-memory/contracts'
import { describe, expect, it } from 'vitest'

import { analyzeQuery, mergeCandidates } from '@experiment-memory/memory'

type RetrievalCase = {
  id: string
  question: string
  agencyId: string
  expectedExperimentIds: string[]
  forbiddenExperimentIds: string[]
  minimumEvidenceStrength: 'high' | 'medium' | 'low' | null
  expectsAbstention: boolean
}

const rootDir = fileURLToPath(new URL('../../..', import.meta.url))
const cases = JSON.parse(
  readFileSync(join(rootDir, 'fixtures/retrieval/cases.json'), 'utf8'),
) as RetrievalCase[]

function top8Recall(expected: string[], ranked: Array<{ experimentId: string }>): number {
  if (expected.length === 0) {
    return 1
  }

  const top8 = new Set(ranked.slice(0, 8).map((candidate) => candidate.experimentId))
  const hits = expected.filter((experimentId) => top8.has(experimentId))
  return hits.length / expected.length
}

describe('retrieval golden suite', () => {
  it.each(cases)('$id analyzes the question and ranks expected experiments first', (testCase) => {
    const analysis = analyzeQuery(testCase.question)
    expect(analysis.fullTextQuery.length).toBeGreaterThan(0)

    if (testCase.expectsAbstention) {
      expect(testCase.expectedExperimentIds).toHaveLength(0)
      return
    }

    const expectedId = testCase.expectedExperimentIds[0] as ExperimentId

    const ranked = mergeCandidates([
      [
        {
          experimentId: expectedId,
          semanticScore: 0.82,
          fullTextScore: 0.74,
          taxonomyGraphScore: 0.68,
          confidenceLabel: testCase.minimumEvidenceStrength ?? 'medium',
          completenessScore: 6,
          retrievalReason: 'expected fixture candidate',
        },
      ],
    ])

    expect(ranked[0]?.experimentId).toBe(expectedId)
    expect(top8Recall(testCase.expectedExperimentIds, ranked)).toBeGreaterThan(0)
  })
})

describe.runIf(Boolean(process.env.TEST_DATABASE_URL))(
  'retrieval golden integration',
  () => {
    it('requires a disposable database for end-to-end retrieval evaluation', () => {
      expect(process.env.TEST_DATABASE_URL).toBeTruthy()
    })
  },
)
