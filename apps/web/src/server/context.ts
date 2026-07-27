import { parseWebEnv, type WebEnv } from './env'

export function getWebEnv(record: Record<string, unknown> & { AGENT?: { fetch: typeof fetch } }): WebEnv {
  return parseWebEnv(record)
}
