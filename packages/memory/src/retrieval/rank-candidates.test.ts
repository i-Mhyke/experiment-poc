import { describe, expect, it } from 'vitest'

import type { ExperimentId } from '@experiment-memory/contracts'

import { mergeCandidates, normalizeFullTextScores } from './rank-candidates'

const exp = (id: string) => id as ExperimentId

describe('rankCandidates', () => {
  it('merges duplicate experiment IDs across lanes', () => {
    const ranked = mergeCandidates([
      [{ experimentId: exp('exp-1'), semanticScore: 0.8, retrievalReason: 'semantic' }],
      [{ experimentId: exp('exp-1'), fullTextScore: 0.4, retrievalReason: 'text' }],
      [{ experimentId: exp('exp-1'), taxonomyGraphScore: 0.5, retrievalReason: 'taxonomy' }],
    ])

    expect(ranked).toHaveLength(1)
    expect(ranked[0]).toMatchObject({
      experimentId: exp('exp-1'),
      semanticScore: 0.8,
      taxonomyGraphScore: 0.5,
      rank: 1,
    })
  })

  it('normalizes full-text scores by the lane maximum', () => {
    const normalized = normalizeFullTextScores([
      { experimentId: exp('exp-1'), fullTextScore: 0.5 },
      { experimentId: exp('exp-2'), fullTextScore: 1.0 },
    ])

    expect(normalized.get('exp-1')).toBe(0.5)
    expect(normalized.get('exp-2')).toBe(1)
  })

  it('treats absent lane scores as zero', () => {
    const ranked = mergeCandidates([
      [{ experimentId: exp('exp-1'), semanticScore: 0.2, retrievalReason: 'semantic' }],
      [{ experimentId: exp('exp-2'), fullTextScore: 0.9, retrievalReason: 'text' }],
    ])

    expect(ranked[0]?.experimentId).toBe(exp('exp-2'))
    expect(ranked.find((candidate) => candidate.experimentId === exp('exp-1'))?.fullTextScore).toBe(0)
    expect(ranked.find((candidate) => candidate.experimentId === exp('exp-2'))?.semanticScore).toBe(0)
  })

  it('breaks ties by confidence, completeness, then experiment ID', () => {
    const ranked = mergeCandidates([
      [
        {
          experimentId: exp('exp-b'),
          semanticScore: 0.5,
          confidenceLabel: 'medium',
          completenessScore: 4,
          retrievalReason: 'semantic',
        },
        {
          experimentId: exp('exp-a'),
          semanticScore: 0.5,
          confidenceLabel: 'high',
          completenessScore: 3,
          retrievalReason: 'semantic',
        },
      ],
    ])

    expect(ranked[0]?.experimentId).toBe(exp('exp-a'))
    expect(ranked[1]?.experimentId).toBe(exp('exp-b'))
  })

  it('caps results at twelve candidates', () => {
    const lane = Array.from({ length: 20 }, (_, index) => ({
      experimentId: exp(`exp-${index}`),
      semanticScore: 1 - index * 0.01,
      retrievalReason: 'semantic',
    }))

    expect(mergeCandidates([lane])).toHaveLength(12)
  })

  it('uses the configured hybrid weights', () => {
    const ranked = mergeCandidates([
      [
        {
          experimentId: exp('exp-1'),
          semanticScore: 1,
          fullTextScore: 1,
          taxonomyGraphScore: 1,
          retrievalReason: 'all lanes',
        },
      ],
    ])

    expect(ranked[0]?.finalScore).toBeCloseTo(1)
  })
})
