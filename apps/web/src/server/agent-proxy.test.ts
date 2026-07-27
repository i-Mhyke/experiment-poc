import { describe, expect, it, vi } from 'vitest'

import { isAllowedAgentPath, proxyAgentRequest, sanitizeProxyRequest } from './agent-proxy'

describe('proxyAgentRequest', () => {
  const env = {
    FLUE_INTERNAL_TOKEN: 'a'.repeat(32),
    AGENT_BASE_URL: 'http://127.0.0.1:8788',
  }

  it('allows ingest workflow paths', () => {
    expect(isAllowedAgentPath('/workflows/ingest-source')).toBe(true)
    expect(isAllowedAgentPath('/workflows/ask-memory/runs')).toBe(true)
    expect(isAllowedAgentPath('/runs/abc123')).toBe(true)
  })

  it('rejects arbitrary paths', async () => {
    const response = await proxyAgentRequest(
      new Request('https://app.test/api/flue/admin'),
      env,
    )
    expect(response.status).toBe(404)
  })

  it('strips caller credentials before forwarding', () => {
    const request = new Request('https://app.test/api/flue/workflows/ask-memory', {
      headers: {
        authorization: 'Bearer user-token',
        cookie: 'session=1',
        'x-flue-internal-token': 'old',
      },
    })

    const sanitized = sanitizeProxyRequest(request)
    expect(sanitized.headers.get('authorization')).toBeNull()
    expect(sanitized.headers.get('cookie')).toBeNull()
    expect(sanitized.headers.get('x-flue-internal-token')).toBeNull()
  })

  it('preserves method and forwards through agent base url', async () => {
    const fetchMock = vi.fn(async () => new Response('ok', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    const response = await proxyAgentRequest(
      new Request('https://app.test/api/flue/workflows/ask-memory', {
        method: 'POST',
        body: JSON.stringify({ ok: true }),
        headers: { 'content-type': 'application/json' },
      }),
      env,
    )

    expect(fetchMock).toHaveBeenCalled()
    const forwarded = fetchMock.mock.calls[0]?.[0] as Request | undefined
    expect(forwarded).toBeDefined()
    expect(forwarded!.method).toBe('POST')
    expect(forwarded!.headers.get('authorization')).toBe(`Bearer ${env.FLUE_INTERNAL_TOKEN}`)
    expect(response.status).toBe(200)
  })
})
