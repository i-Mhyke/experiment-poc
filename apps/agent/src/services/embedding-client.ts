import {
  EMBEDDING_DIMENSIONS,
  EMBEDDING_MODEL,
  MAX_EMBEDDING_BATCH_SIZE,
} from './model-config'

export type EmbeddingClient = {
  embed(texts: string[]): Promise<number[][]>
}

export type OpenAIEmbeddingClientOptions = {
  model?: string
  dimensions?: number
  fetchImpl?: typeof fetch
  maxBatchSize?: number
  maxRetries?: number
}

export class EmbeddingClientError extends Error {
  readonly status?: number | undefined
  readonly retryable: boolean

  constructor(message: string, options?: { status?: number; retryable?: boolean }) {
    super(message)
    this.name = 'EmbeddingClientError'
    this.status = options?.status ?? undefined
    this.retryable = options?.retryable ?? false
  }
}

const NON_RETRYABLE_STATUSES = new Set([400, 401, 403])

export function createOpenAIEmbeddingClient(
  apiKey: string,
  options: OpenAIEmbeddingClientOptions = {},
): EmbeddingClient {
  const model = options.model ?? EMBEDDING_MODEL
  const dimensions = options.dimensions ?? EMBEDDING_DIMENSIONS
  const fetchImpl = options.fetchImpl ?? fetch
  const maxBatchSize = options.maxBatchSize ?? MAX_EMBEDDING_BATCH_SIZE
  const maxRetries = options.maxRetries ?? 2

  return {
    async embed(texts: string[]): Promise<number[][]> {
      const nonEmpty = texts
        .map((text, index) => ({ text: text.trim(), index }))
        .filter((entry) => entry.text.length > 0)

      if (nonEmpty.length === 0) {
        return texts.map(() => [])
      }

      const results = new Array<number[]>(texts.length)
      for (let offset = 0; offset < nonEmpty.length; offset += maxBatchSize) {
        const batch = nonEmpty.slice(offset, offset + maxBatchSize)
        const vectors = await embedBatch(
          fetchImpl,
          apiKey,
          model,
          dimensions,
          batch.map((entry) => entry.text),
          maxRetries,
        )

        for (let batchIndex = 0; batchIndex < batch.length; batchIndex += 1) {
          const sourceIndex = batch[batchIndex]?.index
          const vector = vectors[batchIndex]
          if (sourceIndex === undefined || !vector) {
            throw new EmbeddingClientError('Missing embedding vector in response')
          }
          results[sourceIndex] = vector
        }
      }

      return results.map((vector) => vector ?? [])
    },
  }
}

async function embedBatch(
  fetchImpl: typeof fetch,
  apiKey: string,
  model: string,
  dimensions: number,
  inputs: string[],
  maxRetries: number,
): Promise<number[][]> {
  let lastError: unknown

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const response = await fetchImpl('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
          authorization: `Bearer ${apiKey}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model,
          input: inputs,
          dimensions,
        }),
      })

      if (!response.ok) {
        const retryable =
          response.status === 429 ||
          response.status >= 500 ||
          !NON_RETRYABLE_STATUSES.has(response.status)

        throw new EmbeddingClientError(`Embedding request failed with ${response.status}`, {
          status: response.status,
          retryable,
        })
      }

      const payload = (await response.json()) as {
        data?: Array<{ index: number; embedding: number[] }>
      }

      if (!payload.data || payload.data.length !== inputs.length) {
        throw new EmbeddingClientError('Malformed embedding response length')
      }

      const ordered = [...payload.data].sort((left, right) => left.index - right.index)
      return ordered.map((entry, index) => {
        if (entry.embedding.length !== dimensions) {
          throw new EmbeddingClientError(
            `Embedding vector at index ${index} has invalid length ${entry.embedding.length}`,
          )
        }
        return entry.embedding
      })
    } catch (error) {
      lastError = error
      const retryable =
        error instanceof EmbeddingClientError
          ? error.retryable
          : error instanceof TypeError

      if (!retryable || attempt === maxRetries) {
        throw error
      }

      await sleep(250 * (attempt + 1))
    }
  }

  throw lastError
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}
