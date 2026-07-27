import { createDatabase, type Database } from '@experiment-memory/database'
import { env } from 'cloudflare:workers'

import { getWebEnv } from './context'

let cached: Database | undefined

export function getDatabase(): Database {
  if (!cached) {
    cached = createDatabase(getWebEnv(env as Record<string, unknown> & { AGENT?: { fetch: typeof fetch } }).DATABASE_URL)
  }
  return cached
}
