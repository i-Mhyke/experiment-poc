import { describe, expect, it } from 'vitest'

import * as v from 'valibot'

import { AgencyIdSchema, SourceIdSchema } from '@experiment-memory/contracts'

import { segmentPassages } from './segment-passages'
import type { ContentBlock } from './clean-html'

const sourceId = v.parse(SourceIdSchema, '11111111-1111-4111-8111-111111111111')

function paragraph(text: string, ordinal: number, headingPath: string[] = ['Results']): ContentBlock {
  return {
    kind: 'paragraph',
    text,
    headingPath,
    ordinal,
  }
}

function repeat(char: string, count: number): string {
  return char.repeat(count)
}

describe('segmentPassages', () => {
  it('targets passages between 2400 and 3200 characters', () => {
    const blocks = [
      paragraph(repeat('a', 1500), 0),
      paragraph(repeat('b', 1500), 1),
      paragraph(repeat('c', 1500), 2),
    ]

    const passages = segmentPassages(sourceId, blocks)
    expect(passages.length).toBeGreaterThan(1)
    for (const passage of passages.slice(0, -1)) {
      expect(passage.passageText.length).toBeGreaterThanOrEqual(2400)
      expect(passage.passageText.length).toBeLessThanOrEqual(3200)
    }
  })

  it('splits a single oversized block on sentence boundaries', () => {
    const sentence = 'This is a sentence. '
    const text = sentence.repeat(200)
    const passages = segmentPassages(sourceId, [paragraph(text, 0)])

    expect(passages.length).toBeGreaterThan(1)
    expect(passages.every((passage) => passage.passageText.length <= 3200)).toBe(true)
  })

  it('carries heading overlap into the next passage when needed', () => {
    const blocks = [
      paragraph(repeat('x', 2600), 0),
      {
        kind: 'heading' as const,
        text: 'Results',
        headingPath: ['Results'],
        ordinal: 1,
      },
      paragraph(repeat('y', 2600), 2),
    ]

    const passages = segmentPassages(sourceId, blocks)
    expect(passages[1]?.passageText.startsWith('Results')).toBe(true)
    expect(passages[1]?.locationLabel).toMatch(/^results:passage-2$/)
  })

  it('produces stable ordinals, labels, and hashes', () => {
    const blocks = [
      paragraph(repeat('m', 1300), 0, ['Metrics']),
      paragraph(repeat('n', 1300), 1, ['Metrics']),
      paragraph(repeat('o', 1300), 2, ['Metrics']),
    ]

    const first = segmentPassages(sourceId, blocks)
    const second = segmentPassages(sourceId, blocks)

    expect(first).toEqual(second)
    expect(first.map((passage) => passage.contentHash)).toEqual(
      second.map((passage) => passage.contentHash),
    )
  })

  it('records original block ordinals', () => {
    const blocks = [paragraph(repeat('p', 1300), 4), paragraph(repeat('q', 1300), 9)]
    const passages = segmentPassages(sourceId, blocks)
    expect(passages[0]?.blockOrdinals).toEqual([4, 9])
  })
})
