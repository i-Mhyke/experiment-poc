import * as v from 'valibot'

const postgresUrl = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(1),
  v.regex(/^postgres(ql)?:\/\//),
)

const internalToken = v.pipe(v.string(), v.trim(), v.minLength(32))

export const WebEnvSchema = v.object({
  DATABASE_URL: postgresUrl,
  FLUE_INTERNAL_TOKEN: internalToken,
  AGENT_BASE_URL: v.optional(v.pipe(v.string(), v.trim(), v.url())),
})

export type WebEnv = v.InferOutput<typeof WebEnvSchema> & {
  AGENT?: { fetch: typeof fetch }
}

export function parseWebEnv(
  env: Record<string, unknown> & { AGENT?: { fetch: typeof fetch } },
): WebEnv {
  const parsed = v.parse(WebEnvSchema, env)
  return {
    ...parsed,
    ...(env.AGENT ? { AGENT: env.AGENT } : {}),
  }
}
