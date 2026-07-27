import { describe, expect, it } from 'vitest'

import { parseAgentEnv } from './env'

const VALID_TOKEN = 'b'.repeat(32)

describe('parseAgentEnv', () => {
  it('requires database URL and OpenAI key', () => {
    expect(() =>
      parseAgentEnv({
        FLUE_INTERNAL_TOKEN: VALID_TOKEN,
      }),
    ).toThrow()

    expect(() =>
      parseAgentEnv({
        DATABASE_URL: 'postgresql://user:pass@localhost/db',
        FLUE_INTERNAL_TOKEN: VALID_TOKEN,
      }),
    ).toThrow()
  })

  it('rejects a short internal token', () => {
    expect(() =>
      parseAgentEnv({
        DATABASE_URL: 'postgresql://user:pass@localhost/db',
        OPENAI_API_KEY: 'sk-test',
        FLUE_INTERNAL_TOKEN: 'short',
      }),
    ).toThrow()
  })

  it('applies approved model defaults', () => {
    const env = parseAgentEnv({
      DATABASE_URL: 'postgresql://user:pass@localhost/db',
      OPENAI_API_KEY: 'sk-test',
      FLUE_INTERNAL_TOKEN: VALID_TOKEN,
    })

    expect(env.extractionModel).toBe('openai/gpt-5.4-mini')
    expect(env.synthesisModel).toBe('openai/gpt-5.4-mini')
    expect(env.embeddingModel).toBe('text-embedding-3-small')
    expect(env.embeddingDimensions).toBe(1536)
  })
})
