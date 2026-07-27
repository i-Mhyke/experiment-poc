import type { FailureCategory } from '@experiment-memory/contracts'

import {
  FETCH_TIMEOUT_MS,
  MAX_HTML_BYTES,
  MAX_REDIRECTS,
  RETRY_DELAYS_MS,
  sleep,
} from '../shared'

export type FetchUrlErrorCode = Extract<
  FailureCategory,
  | 'invalid_input'
  | 'source_unavailable'
  | 'source_too_large'
  | 'unsupported_content'
>

export class FetchUrlError extends Error {
  readonly code: FetchUrlErrorCode

  constructor(code: FetchUrlErrorCode, message: string) {
    super(message)
    this.name = 'FetchUrlError'
    this.code = code
  }
}

export type FetchedHtml = {
  requestedUrl: string
  finalUrl: string
  status: number
  contentType: string
  html: string
  retrievedAt: string
  headers: Record<string, string>
}

export type FetchImplementation = (
  input: string,
  init?: RequestInit,
) => Promise<Response>

const SAFE_HEADER_NAMES = new Set([
  'cache-control',
  'content-language',
  'content-type',
  'date',
  'etag',
  'last-modified',
])

const HTML_CONTENT_TYPE = /text\/html|application\/xhtml\+xml/i

export async function fetchPublicHtml(
  url: string,
  fetchImpl: FetchImplementation,
): Promise<FetchedHtml> {
  const requestedUrl = validateRequestUrl(url)
  let lastError: unknown

  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
    try {
      return await fetchOnce(requestedUrl, fetchImpl)
    } catch (error) {
      lastError = error
      if (!isRetryable(error) || attempt === RETRY_DELAYS_MS.length) {
        throw error
      }
      await sleep(RETRY_DELAYS_MS[attempt] ?? 750)
    }
  }

  throw lastError
}

async function fetchOnce(
  requestedUrl: string,
  fetchImpl: FetchImplementation,
): Promise<FetchedHtml> {
  let currentUrl = requestedUrl

  for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount += 1) {
    const response = await fetchImpl(currentUrl, {
      redirect: 'manual',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    })

    if (isRedirectStatus(response.status)) {
      if (redirectCount === MAX_REDIRECTS) {
        throw new FetchUrlError(
          'source_unavailable',
          'Exceeded maximum redirect count',
        )
      }

      const location = response.headers.get('location')
      if (!location) {
        throw new FetchUrlError(
          'source_unavailable',
          'Redirect response missing location header',
        )
      }

      currentUrl = resolveRedirectUrl(currentUrl, location)
      validateRequestUrl(currentUrl)
      continue
    }

    if (response.status < 200 || response.status >= 300) {
      throw new FetchUrlError(
        'source_unavailable',
        `Unexpected response status ${response.status}`,
      )
    }

    const contentType = response.headers.get('content-type') ?? ''
    if (!HTML_CONTENT_TYPE.test(contentType)) {
      throw new FetchUrlError(
        'unsupported_content',
        `Unsupported content type: ${contentType || 'unknown'}`,
      )
    }

    const html = await readBodyWithLimit(response, MAX_HTML_BYTES)

    return {
      requestedUrl,
      finalUrl: currentUrl,
      status: response.status,
      contentType,
      html,
      retrievedAt: new Date().toISOString(),
      headers: pickSafeHeaders(response.headers),
    }
  }

  throw new FetchUrlError('source_unavailable', 'Redirect loop detected')
}

export function validateRequestUrl(url: string): string {
  let parsed: URL

  try {
    parsed = new URL(url)
  } catch {
    throw new FetchUrlError('invalid_input', 'Invalid URL')
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new FetchUrlError('invalid_input', 'Only HTTP and HTTPS URLs are allowed')
  }

  if (parsed.username || parsed.password) {
    throw new FetchUrlError('invalid_input', 'URL credentials are not allowed')
  }

  const port = parsed.port ? Number(parsed.port) : parsed.protocol === 'https:' ? 443 : 80
  if (port !== 80 && port !== 443) {
    throw new FetchUrlError('invalid_input', 'Only ports 80 and 443 are allowed')
  }

  if (isPrivateHost(parsed.hostname)) {
    throw new FetchUrlError('invalid_input', 'Private or local network hosts are not allowed')
  }

  return parsed.toString()
}

function resolveRedirectUrl(currentUrl: string, location: string): string {
  return new URL(location, currentUrl).toString()
}

function isRedirectStatus(status: number): boolean {
  return status >= 300 && status < 400
}

function isPrivateHost(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, '')

  if (
    lower === 'localhost' ||
    lower.endsWith('.localhost') ||
    lower === '::1' ||
    lower === '0:0:0:0:0:0:0:1'
  ) {
    return true
  }

  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(lower)
  if (ipv4Match) {
    const octets = ipv4Match.slice(1).map(Number) as [number, number, number, number]
    const [a, b] = octets

    if (octets.some((octet) => octet > 255)) {
      return true
    }

    if (a === 127 || a === 10 || a === 0) {
      return true
    }

    if (a === 169 && b === 254) {
      return true
    }

    if (a === 172 && b >= 16 && b <= 31) {
      return true
    }

    if (a === 192 && b === 168) {
      return true
    }
  }

  if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')) {
    return true
  }

  return false
}

async function readBodyWithLimit(
  response: Response,
  maxBytes: number,
): Promise<string> {
  if (!response.body) {
    const text = await response.text()
    if (text.length > maxBytes) {
      throw new FetchUrlError('source_too_large', 'Response exceeded size limit')
    }
    return text
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let total = 0
  let result = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) {
      break
    }

    total += value.byteLength
    if (total > maxBytes) {
      await reader.cancel()
      throw new FetchUrlError('source_too_large', 'Response exceeded size limit')
    }

    result += decoder.decode(value, { stream: true })
  }

  result += decoder.decode()
  return result
}

function pickSafeHeaders(headers: Headers): Record<string, string> {
  const safe: Record<string, string> = {}

  headers.forEach((value, key) => {
    if (SAFE_HEADER_NAMES.has(key.toLowerCase())) {
      safe[key.toLowerCase()] = value
    }
  })

  return safe
}

function isRetryable(error: unknown): boolean {
  if (error instanceof FetchUrlError) {
    return error.code === 'source_unavailable'
  }

  if (error instanceof DOMException && error.name === 'TimeoutError') {
    return true
  }

  if (error instanceof Error && error.name === 'AbortError') {
    return true
  }

  return false
}
