import { describe, expect, it } from 'vitest'

import { expandGraph, type MemoryGraphEdge } from './expand-graph'

const agencyA = 'agency-a'
const agencyB = 'agency-b'

function edge(partial: Partial<MemoryGraphEdge> & Pick<MemoryGraphEdge, 'sourceNodeId' | 'targetNodeId'>): MemoryGraphEdge {
  return {
    agencyId: agencyA,
    sourceNodeType: 'experiment',
    relation: 'measures',
    targetNodeType: 'concept',
    experimentId: partial.sourceNodeId,
    metadata: { label: 'AOV', conceptType: 'metric' },
    ...partial,
  }
}

describe('expandGraph', () => {
  it('expands metric concepts to experiments with a direct score of 1.0', () => {
    const expansions = expandGraph(
      [],
      ['metric-aov'],
      [
        edge({
          sourceNodeId: 'exp-2',
          targetNodeId: 'metric-aov',
          experimentId: 'exp-2',
        }),
      ],
      agencyA,
      new Set(['metric-aov']),
    )

    expect(expansions).toEqual([
      expect.objectContaining({
        experimentId: 'exp-2',
        score: 1,
        reason: 'Same metric: AOV',
      }),
    ])
  })

  it('expands shared concepts across experiments in two hops', () => {
    const expansions = expandGraph(
      [{ experimentId: 'exp-1', agencyId: agencyA }],
      [],
      [
        edge({
          sourceNodeId: 'exp-1',
          targetNodeId: 'metric-aov',
          experimentId: 'exp-1',
        }),
        edge({
          sourceNodeId: 'exp-2',
          targetNodeId: 'metric-aov',
          experimentId: 'exp-2',
        }),
      ],
      agencyA,
    )

    expect(expansions).toEqual([
      expect.objectContaining({
        experimentId: 'exp-2',
        score: 0.5,
        path: expect.arrayContaining(['experiment:exp-1', 'concept:metric-aov', 'experiment:exp-2']),
      }),
    ])
  })

  it('does not re-expand seed experiments through learning edges', () => {
    const expansions = expandGraph(
      [{ experimentId: 'exp-1', agencyId: agencyA }],
      [],
      [
        {
          agencyId: agencyA,
          sourceNodeType: 'experiment',
          sourceNodeId: 'exp-1',
          relation: 'reports',
          targetNodeType: 'learning',
          targetNodeId: 'learning-1',
          experimentId: 'exp-1',
          metadata: { label: 'Shorter forms help' },
        },
      ],
      agencyA,
    )

    expect(expansions).toHaveLength(0)
  })

  it('deduplicates duplicate paths and keeps the highest score', () => {
    const expansions = expandGraph(
      [{ experimentId: 'exp-1', agencyId: agencyA }],
      ['metric-aov'],
      [
        edge({
          sourceNodeId: 'exp-1',
          targetNodeId: 'metric-aov',
          experimentId: 'exp-1',
        }),
        edge({
          sourceNodeId: 'exp-2',
          targetNodeId: 'metric-aov',
          experimentId: 'exp-2',
        }),
        edge({
          sourceNodeId: 'exp-2',
          targetNodeId: 'metric-aov',
          experimentId: 'exp-2',
        }),
      ],
      agencyA,
      new Set(['metric-aov']),
    )

    expect(expansions.filter((item) => item.experimentId === 'exp-2')).toHaveLength(1)
  })

  it('rejects agency mismatches', () => {
    const expansions = expandGraph(
      [{ experimentId: 'exp-1', agencyId: agencyA }],
      [],
      [
        edge({
          agencyId: agencyB,
          sourceNodeId: 'exp-9',
          targetNodeId: 'metric-aov',
          experimentId: 'exp-9',
        }),
      ],
      agencyA,
    )

    expect(expansions).toHaveLength(0)
  })
})
