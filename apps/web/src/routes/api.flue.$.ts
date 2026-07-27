import { createFileRoute } from '@tanstack/react-router'
import { env } from 'cloudflare:workers'

import { proxyAgentRequest } from '../server/agent-proxy'
import { parseWebEnv } from '../server/env'

export const Route = createFileRoute('/api/flue/$')({
  server: {
    handlers: {
      ANY: async ({ request }) =>
        proxyAgentRequest(
          request,
          parseWebEnv(env as Record<string, unknown> & { AGENT?: { fetch: typeof fetch } }),
        ),
    },
  },
})
