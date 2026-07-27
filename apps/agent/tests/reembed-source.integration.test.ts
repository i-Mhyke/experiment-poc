import { describe, expect, it } from 'vitest'

import { createFixtureEmbeddingClient } from './fixtures/embeddings'
import { isPassageEmbeddingStale } from '../src/services/reembedding'
import { EMBEDDING_DIMENSIONS, EMBEDDING_MODEL, EMBEDDING_VERSION } from '../src/services/model-config'

describe('reembed workflow fixtures', () => {
  it('detects stale passage embeddings for recovery', () => {
    expect(
      isPassageEmbeddingStale({
        id: 'passage-1',
        ordinal: 0,
        headingPath: null,
        locationLabel: 'content:passage-1',
        passageText: 'text',
        contentHash: 'hash',
        embedding: null,
        embeddingModel: null,
        embeddingDimensions: null,
        embeddingVersion: null,
        embeddedAt: null,
      }),
    ).toBe(true)

    expect(
      isPassageEmbeddingStale({
        id: 'passage-1',
        ordinal: 0,
        headingPath: null,
        locationLabel: 'content:passage-1',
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

  it('uses fixture embeddings without external requests', async () => {
    const client = createFixtureEmbeddingClient()
    await client.embed(['passage one'])
    expect(client.calls).toHaveLength(1)
  })
})
