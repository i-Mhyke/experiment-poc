import { describe, expect, it } from 'vitest'

import { createApp } from './app'

const bindings = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/experiment_memory',
  OPENAI_API_KEY: 'sk-test',
  FLUE_INTERNAL_TOKEN: 'c'.repeat(32),
}

describe('agent app', () => {
  it('exposes a health endpoint', async () => {
    const response = await createApp(bindings).request('http://localhost/health')
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({
      status: 'ok',
      service: 'experiment-memory-agent',
    })
  })

  it('protects workflow routes without a bearer token', async () => {
    const response = await createApp(bindings).request(
      'http://localhost/workflows',
    )
    expect(response.status).toBe(401)
  })
})
