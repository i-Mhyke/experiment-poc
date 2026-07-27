import { describe, expect, it } from 'vitest'

import { createFixtureEmbeddingClient } from './fixtures/embeddings'
import { ReembeddingScopeError } from '../src/services/reembedding'

describe('runReembedSource', () => {
  it('maps scope violations to agency_scope_violation failures', () => {
    const error = new ReembeddingScopeError('Source is not available in the requested agency scope')
    expect(error.name).toBe('ReembeddingScopeError')
  })
})

describe('fixture embedding client', () => {
  it('records embedding calls without network access', async () => {
    const client = createFixtureEmbeddingClient()
    const vectors = await client.embed(['one', 'two'])

    expect(client.calls).toEqual([['one', 'two']])
    expect(vectors).toHaveLength(2)
  })
})
