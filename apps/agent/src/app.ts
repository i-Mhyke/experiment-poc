import { flue } from '@flue/runtime/routing'
import { Hono } from 'hono'

import { requireInternalToken } from './auth/internal'

export type AgentBindings = {
  DATABASE_URL: string
  OPENAI_API_KEY: string
  FLUE_INTERNAL_TOKEN: string
}

export function createApp(bindings: AgentBindings) {
  const app = new Hono<{ Bindings: AgentBindings }>()

  app.get('/health', (context) =>
    context.json({
      status: 'ok',
      service: 'experiment-memory-agent',
    }),
  )

  const protectedPaths = ['/workflows/*', '/runs/*']
  for (const path of protectedPaths) {
    app.use(path, requireInternalToken(bindings.FLUE_INTERNAL_TOKEN))
  }

  app.route('/', flue())

  return app
}

export default {
  fetch(request: Request, env: AgentBindings) {
    return createApp(env).fetch(request, env)
  },
}
