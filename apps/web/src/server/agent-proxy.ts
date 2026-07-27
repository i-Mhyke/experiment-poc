const MAX_BODY_BYTES = 2.5 * 1024 * 1024

const allowedPaths = [
  /^\/workflows\/ingest-source(?:\/.*)?$/,
  /^\/workflows\/reembed-source(?:\/.*)?$/,
  /^\/workflows\/ask-memory(?:\/.*)?$/,
  /^\/runs\/[A-Za-z0-9_-]+$/,
]

const STRIPPED_REQUEST_HEADERS = [
  'authorization',
  'cookie',
  'cf-access-jwt-assertion',
  'x-flue-internal-token',
]

const ALLOWED_RESPONSE_HEADERS = [
  'content-type',
  'cache-control',
  'x-flue-run-id',
  'x-run-id',
]

type AgentBinding = { fetch: typeof fetch }

export function isAllowedAgentPath(pathname: string): boolean {
  return allowedPaths.some((pattern) => pattern.test(pathname))
}

export async function proxyAgentRequest(
  request: Request,
  env: {
    AGENT?: AgentBinding
    FLUE_INTERNAL_TOKEN: string
    AGENT_BASE_URL?: string | undefined
  },
): Promise<Response> {
  const url = new URL(request.url)
  const pathname = url.pathname.replace(/^\/api\/flue/, '') || '/'

  if (!isAllowedAgentPath(pathname)) {
    return new Response('Not found', { status: 404 })
  }

  const contentLength = Number(request.headers.get('content-length') ?? '0')
  if (contentLength > MAX_BODY_BYTES) {
    return new Response('Payload too large', { status: 413 })
  }

  const headers = new Headers()
  const incomingHeaders = new Headers(request.headers)
  for (const name of STRIPPED_REQUEST_HEADERS) {
    incomingHeaders.delete(name)
  }

  const forwardContentType = incomingHeaders.get('content-type')
  const forwardAccept = incomingHeaders.get('accept')
  if (forwardContentType) headers.set('content-type', forwardContentType)
  if (forwardAccept) headers.set('accept', forwardAccept)
  headers.set('authorization', `Bearer ${env.FLUE_INTERNAL_TOKEN}`)

  const upstreamUrl = env.AGENT_BASE_URL
    ? new URL(pathname + url.search, env.AGENT_BASE_URL)
    : new URL(pathname + url.search, 'https://agent.invalid')

  const body =
    request.method === 'GET' || request.method === 'HEAD'
      ? undefined
      : await request.text()

  const upstreamRequest = new Request(upstreamUrl, {
    method: request.method,
    headers,
    ...(body ? { body } : {}),
    redirect: 'manual',
  })

  let upstream: Response
  try {
    upstream = env.AGENT
      ? await env.AGENT.fetch(upstreamRequest)
      : await fetch(upstreamRequest)
  } catch {
    return new Response('Agent unavailable', { status: 502 })
  }

  const responseHeaders = new Headers()
  for (const name of ALLOWED_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name)
    if (value) {
      responseHeaders.set(name, value)
    }
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  })
}

export function sanitizeProxyRequest(request: Request): Request {
  const headers = new Headers(request.headers)
  for (const name of STRIPPED_REQUEST_HEADERS) {
    headers.delete(name)
  }
  return new Request(request.url, {
    method: request.method,
    headers,
    body: request.body,
  })
}
