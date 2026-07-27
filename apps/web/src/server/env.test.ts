import { describe, expect, it } from 'vitest'

import { parseWebEnv } from './env'

const VALID_TOKEN = 'a'.repeat(32)

describe('parseWebEnv', () => {
  it('requires a PostgreSQL database URL', () => {
    expect(() =>
      parseWebEnv({
        FLUE_INTERNAL_TOKEN: VALID_TOKEN,
      }),
    ).toThrow()
  })

  it('rejects a short internal token', () => {
    expect(() =>
      parseWebEnv({
        DATABASE_URL: 'postgresql://user:pass@localhost/db',
        FLUE_INTERNAL_TOKEN: 'short',
      }),
    ).toThrow()
  })

  it('accepts optional agent base URL for local development', () => {
    const env = parseWebEnv({
      DATABASE_URL: 'postgresql://user:pass@localhost/db',
      FLUE_INTERNAL_TOKEN: VALID_TOKEN,
      AGENT_BASE_URL: 'http://127.0.0.1:8788',
    })

    expect(env.AGENT_BASE_URL).toBe('http://127.0.0.1:8788')
  })
})
