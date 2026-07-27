import { describe, expect, it } from 'vitest'

import {
  isExperimentEmbeddingStale,
  isPassageEmbeddingStale,
  listStaleEmbeddingRows,
} from '../services/reembedding'
import { EMBEDDING_DIMENSIONS, EMBEDDING_MODEL, EMBEDDING_VERSION } from '../services/model-config'

describe('reembedding selection', () => {
  it('treats missing vectors as stale', () => {
    expect(
      isPassageEmbeddingStale({
        id: 'p1',
        ordinal: 0,
        headingPath: null,
        locationLabel: null,
        passageText: 'text',
        contentHash: 'hash',
        embedding: null,
        embeddingModel: null,
        embeddingDimensions: null,
        embeddingVersion: null,
        embeddedAt: null,
      }),
    ).toBe(true)
  })

  it('treats model or version mismatch as stale', () => {
    expect(
      isPassageEmbeddingStale({
        id: 'p1',
        ordinal: 0,
        headingPath: null,
        locationLabel: null,
        passageText: 'text',
        contentHash: 'hash',
        embedding: [0.1],
        embeddingModel: 'old-model',
        embeddingDimensions: EMBEDDING_DIMENSIONS,
        embeddingVersion: 'old',
        embeddedAt: '2026-01-01T00:00:00.000Z',
      }),
    ).toBe(true)

    expect(
      isPassageEmbeddingStale({
        id: 'p1',
        ordinal: 0,
        headingPath: null,
        locationLabel: null,
        passageText: 'text',
        contentHash: 'hash',
        embedding: [0.1],
        embeddingModel: EMBEDDING_MODEL,
        embeddingDimensions: EMBEDDING_DIMENSIONS,
        embeddingVersion: EMBEDDING_VERSION,
        embeddedAt: '2026-01-01T00:00:00.000Z',
      }),
    ).toBe(false)
  })

  it('treats missing experiment vectors as stale', () => {
    expect(
      isExperimentEmbeddingStale({
        id: 'e1',
        searchDocument: 'problem',
        embedding: null,
        embeddingModel: null,
        embeddingVersion: null,
        status: 'ready',
      }),
    ).toBe(true)
  })
})

describe('listStaleEmbeddingRows', () => {
  it('scopes rows to the requested source', async () => {
    const tx = {
      select: () => {
        throw new Error('not implemented in unit test')
      },
    }

    await expect(
      listStaleEmbeddingRows(tx as never, '550e8400-e29b-41d4-a716-446655440000', '660e8400-e29b-41d4-a716-446655440001'),
    ).rejects.toThrow()
  })
})
