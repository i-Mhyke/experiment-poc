import type { Context, MiddlewareHandler } from 'hono'

const MIN_TOKEN_BYTES = 32

async function digestToken(token: string): Promise<string> {
  const data = new TextEncoder().encode(token)
  const hash = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

function extractBearerToken(authorization: string | undefined): string | null {
  if (!authorization) {
    return null
  }

  const [scheme, token] = authorization.split(' ')
  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    return null
  }

  return token.trim()
}

export function requireInternalToken(
  configuredToken: string | undefined,
): MiddlewareHandler {
  return async (context: Context, next) => {
    if (!configuredToken || configuredToken.length < MIN_TOKEN_BYTES) {
      return context.json({ error: 'Internal auth is not configured' }, 503)
    }

    const presented = extractBearerToken(context.req.header('authorization'))
    if (!presented) {
      return context.json({ error: 'Unauthorized' }, 401)
    }

    const [expectedDigest, presentedDigest] = await Promise.all([
      digestToken(configuredToken),
      digestToken(presented),
    ])

    if (expectedDigest !== presentedDigest) {
      return context.json({ error: 'Unauthorized' }, 401)
    }

    return next()
  }
}
