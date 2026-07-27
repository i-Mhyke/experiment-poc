import * as v from 'valibot'

const postgresUrl = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(1),
  v.regex(/^postgres(ql)?:\/\//),
)

const internalToken = v.pipe(v.string(), v.trim(), v.minLength(32))

const openAiKey = v.pipe(v.string(), v.trim(), v.minLength(1))

const DEFAULT_EXTRACTION_MODEL = 'openai/gpt-5.4-mini'
const DEFAULT_SYNTHESIS_MODEL = 'openai/gpt-5.4-mini'
const DEFAULT_EMBEDDING_MODEL = 'text-embedding-3-small'
const EMBEDDING_DIMENSIONS = 1536 as const

export const AgentEnvSchema = v.object({
  DATABASE_URL: postgresUrl,
  OPENAI_API_KEY: openAiKey,
  FLUE_INTERNAL_TOKEN: internalToken,
  EXTRACTION_MODEL: v.optional(v.pipe(v.string(), v.trim(), v.minLength(1))),
  SYNTHESIS_MODEL: v.optional(v.pipe(v.string(), v.trim(), v.minLength(1))),
  EMBEDDING_MODEL: v.optional(v.pipe(v.string(), v.trim(), v.minLength(1))),
})

export type AgentEnv = v.InferOutput<typeof AgentEnvSchema> & {
  extractionModel: string
  synthesisModel: string
  embeddingModel: string
  embeddingDimensions: typeof EMBEDDING_DIMENSIONS
}

export function parseAgentEnv(env: Record<string, unknown>): AgentEnv {
  const parsed = v.parse(AgentEnvSchema, env)

  return {
    ...parsed,
    extractionModel: parsed.EXTRACTION_MODEL ?? DEFAULT_EXTRACTION_MODEL,
    synthesisModel: parsed.SYNTHESIS_MODEL ?? DEFAULT_SYNTHESIS_MODEL,
    embeddingModel: parsed.EMBEDDING_MODEL ?? DEFAULT_EMBEDDING_MODEL,
    embeddingDimensions: EMBEDDING_DIMENSIONS,
  }
}
