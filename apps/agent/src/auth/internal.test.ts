import { Hono } from 'hono'
import { describe, expect, it } from 'vitest'

import { requireInternalToken } from './internal'

const VALID_TOKEN = 'a'.repeat(32)

function createApp(token: string | undefined) {
  const app = new Hono()
  app.use('*', requireInternalToken(token))
  app.get('/protected', (context) => context.json({ ok: true }))
  return app
}

async function request(
  app: Hono,
  headers: Record<string, string> = {},
) {
  return app.request('http://localhost/protected', { headers })
}

describe('requireInternalToken', () => {
  it('returns 401 when the token is missing', async () => {
    const response = await request(createApp(VALID_TOKEN))
    expect(response.status).toBe(401)
  })

  it('returns 503 when the configured token is too short', async () => {
    const response = await request(createApp('short'), {
      authorization: `Bearer ${VALID_TOKEN}`,
    })
    expect(response.status).toBe(503)
  })

  it('returns 401 for the wrong bearer token', async () => {
    const response = await request(createApp(VALID_TOKEN), {
      authorization: `Bearer ${'b'.repeat(32)}`,
    })
    expect(response.status).toBe(401)
  })

  it('allows a matching bearer token', async () => {
    const response = await request(createApp(VALID_TOKEN), {
      authorization: `Bearer ${VALID_TOKEN}`,
    })
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ ok: true })
  })
})
