import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it, vi } from 'vitest'

import {
  FetchUrlError,
  fetchPublicHtml,
  type FetchImplementation,
} from './fetch-url'

const fixtureDir = join(dirname(fileURLToPath(import.meta.url)), '../../tests/fixtures/html')

function htmlResponse(
  html: string,
  init: { status?: number; contentType?: string; headers?: Record<string, string> } = {},
): Response {
  return new Response(html, {
    status: init.status ?? 200,
    headers: {
      'content-type': init.contentType ?? 'text/html; charset=utf-8',
      ...(init.headers ?? {}),
    },
  })
}

function createFetchMock(
  handler: (url: string, init?: RequestInit) => Response | Promise<Response>,
): FetchImplementation {
  return vi.fn(async (url, init) => handler(url, init))
}

describe('fetchPublicHtml', () => {
  it('fetches successful HTML responses', async () => {
    const fetchImpl = createFetchMock(() => htmlResponse('<html><body>ok</body></html>'))

    const result = await fetchPublicHtml('https://example.com/case-study', fetchImpl)

    expect(result.requestedUrl).toBe('https://example.com/case-study')
    expect(result.finalUrl).toBe('https://example.com/case-study')
    expect(result.status).toBe(200)
    expect(result.html).toContain('ok')
    expect(result.contentType).toContain('text/html')
    expect(result.retrievedAt).toMatch(/^\d{4}-/)
    expect(result.headers['content-type']).toContain('text/html')
    expect(fetchImpl).toHaveBeenCalledWith(
      'https://example.com/case-study',
      expect.objectContaining({ redirect: 'manual' }),
    )
  })

  it('rejects non-HTML responses', async () => {
    const fetchImpl = createFetchMock(() =>
      htmlResponse('{"ok":true}', { contentType: 'application/json' }),
    )

    await expect(fetchPublicHtml('https://example.com/data.json', fetchImpl)).rejects.toMatchObject({
      code: 'unsupported_content',
    })
  })

  it('rejects responses larger than 2 MB', async () => {
    const oversized = 'a'.repeat(2_097_153)
    const fetchImpl = createFetchMock(() => htmlResponse(oversized))

    await expect(fetchPublicHtml('https://example.com/large', fetchImpl)).rejects.toMatchObject({
      code: 'source_too_large',
    })
  })

  it('retries timeouts before failing', async () => {
    vi.useFakeTimers()
    let attempts = 0
    const fetchImpl = createFetchMock(() => {
      attempts += 1
      return Promise.reject(new DOMException('Timed out', 'TimeoutError'))
    })

    const promise = fetchPublicHtml('https://example.com/slow', fetchImpl)
    const rejection = expect(promise).rejects.toBeInstanceOf(DOMException)
    await vi.runAllTimersAsync()
    await rejection
    expect(attempts).toBe(3)
    vi.useRealTimers()
  })

  it('rejects URLs with credentials', async () => {
    const fetchImpl = createFetchMock(() => htmlResponse('<html></html>'))

    await expect(
      fetchPublicHtml('https://user:pass@example.com/private', fetchImpl),
    ).rejects.toMatchObject({ code: 'invalid_input' })
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('rejects localhost targets', async () => {
    const fetchImpl = createFetchMock(() => htmlResponse('<html></html>'))

    await expect(fetchPublicHtml('http://localhost/report', fetchImpl)).rejects.toMatchObject({
      code: 'invalid_input',
    })
  })

  it('rejects private literal IP targets', async () => {
    const fetchImpl = createFetchMock(() => htmlResponse('<html></html>'))

    await expect(fetchPublicHtml('http://192.168.1.10/report', fetchImpl)).rejects.toMatchObject({
      code: 'invalid_input',
    })
  })

  it('rejects redirect loops', async () => {
    const fetchImpl = createFetchMock(() =>
      htmlResponse('', {
        status: 302,
        headers: { location: 'https://example.com/loop' },
      }),
    )

    await expect(fetchPublicHtml('https://example.com/loop', fetchImpl)).rejects.toMatchObject({
      code: 'source_unavailable',
    })
  })

  it('rejects redirects to forbidden targets', async () => {
    const fetchImpl = createFetchMock((url) => {
      if (url === 'https://example.com/start') {
        return htmlResponse('', {
          status: 302,
          headers: { location: 'http://127.0.0.1/private' },
        })
      }
      return htmlResponse('<html></html>')
    })

    await expect(fetchPublicHtml('https://example.com/start', fetchImpl)).rejects.toMatchObject({
      code: 'invalid_input',
    })
  })

  it('follows valid redirects and records the final URL', async () => {
    const fetchImpl = createFetchMock((url) => {
      if (url === 'https://example.com/start') {
        return htmlResponse('', {
          status: 302,
          headers: { location: '/final' },
        })
      }
      return htmlResponse('<html><body>final</body></html>')
    })

    const result = await fetchPublicHtml('https://example.com/start', fetchImpl)
    expect(result.finalUrl).toBe('https://example.com/final')
    expect(result.html).toContain('final')
  })

  it('retries classified 5xx failures', async () => {
    vi.useFakeTimers()
    let attempts = 0
    const fetchImpl = createFetchMock(() => {
      attempts += 1
      if (attempts < 3) {
        return htmlResponse('error', { status: 503, contentType: 'text/html' })
      }
      return htmlResponse('<html><body>recovered</body></html>')
    })

    const promise = fetchPublicHtml('https://example.com/flaky', fetchImpl)
    await vi.runAllTimersAsync()
    const result = await promise
    expect(result.html).toContain('recovered')
    expect(attempts).toBe(3)
    vi.useRealTimers()
  })

  it('wraps fetch failures in FetchUrlError for invalid schemes', async () => {
    await expect(fetchPublicHtml('ftp://example.com/file', vi.fn())).rejects.toBeInstanceOf(
      FetchUrlError,
    )
  })

  it('can fetch fixture HTML', async () => {
    const html = readFileSync(join(fixtureDir, 'article.html'), 'utf8')
    const fetchImpl = createFetchMock(() => htmlResponse(html))
    const result = await fetchPublicHtml('https://example.com/article', fetchImpl)
    expect(result.html).toContain('Checkout Lift Case Study')
  })
})
