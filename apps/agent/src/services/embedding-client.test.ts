import { describe, expect, it, vi } from 'vitest'

import {
  createOpenAIEmbeddingClient,
  EmbeddingClientError,
} from './embedding-client'
import { EMBEDDING_DIMENSIONS } from './model-config'

function vector(seed: number): number[] {
  return Array.from({ length: EMBEDDING_DIMENSIONS }, (_, index) => seed + index * 0.001)
}

describe('createOpenAIEmbeddingClient', () => {
  it('calls the embeddings endpoint with model and dimensions', async () => {
    const fetchImpl = vi.fn(async () =>
      Response.json({
        data: [{ index: 0, embedding: vector(1) }],
      }),
    )

    const client = createOpenAIEmbeddingClient('sk-test', { fetchImpl })
    const result = await client.embed(['hello world'])

    expect(fetchImpl).toHaveBeenCalledWith(
      'https://api.openai.com/v1/embeddings',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          authorization: 'Bearer sk-test',
        }),
      }),
    )

    const body = JSON.parse(String((fetchImpl.mock.calls[0] as [string, RequestInit])[1]?.body))
    expect(body).toMatchObject({
      model: 'text-embedding-3-small',
      dimensions: 1536,
      input: ['hello world'],
    })
    expect(result[0]).toHaveLength(1536)
  })

  it('preserves batch ordering across multiple inputs', async () => {
    const fetchImpl = vi.fn(async (_url, init) => {
      const body = JSON.parse(String(init?.body)) as { input: string[] }
      return Response.json({
        data: body.input.map((text, index) => ({
          index,
          embedding: vector(index + 1),
        })),
      })
    })

    const client = createOpenAIEmbeddingClient('sk-test', { fetchImpl, maxBatchSize: 64 })
    const result = await client.embed(['a', 'b', 'c'])

    expect(result).toHaveLength(3)
    expect(result[0]?.[0]).toBeCloseTo(1)
    expect(result[2]?.[0]).toBeCloseTo(3)
  })

  it('returns empty vectors for empty input strings', async () => {
    const fetchImpl = vi.fn()
    const client = createOpenAIEmbeddingClient('sk-test', { fetchImpl })
    const result = await client.embed(['', '  '])

    expect(fetchImpl).not.toHaveBeenCalled()
    expect(result).toEqual([[], []])
  })

  it('rejects malformed vector lengths', async () => {
    const fetchImpl = vi.fn(async () =>
      Response.json({
        data: [{ index: 0, embedding: [0.1, 0.2] }],
      }),
    )

    const client = createOpenAIEmbeddingClient('sk-test', { fetchImpl })
    await expect(client.embed(['hello'])).rejects.toBeInstanceOf(EmbeddingClientError)
  })

  it('retries retryable 429 responses', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response('rate limited', { status: 429 }))
      .mockResolvedValueOnce(
        Response.json({
          data: [{ index: 0, embedding: vector(1) }],
        }),
      )

    const client = createOpenAIEmbeddingClient('sk-test', { fetchImpl, maxRetries: 1 })
    await client.embed(['hello'])

    expect(fetchImpl).toHaveBeenCalledTimes(2)
  })

  it('does not retry 400 responses', async () => {
    const fetchImpl = vi.fn(async () => new Response('bad request', { status: 400 }))
    const client = createOpenAIEmbeddingClient('sk-test', { fetchImpl, maxRetries: 2 })

    await expect(client.embed(['hello'])).rejects.toMatchObject({ status: 400 })
    expect(fetchImpl).toHaveBeenCalledTimes(1)
  })
})
