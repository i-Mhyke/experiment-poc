import type { AgentBindings } from '../app'
import { parseAgentEnv } from '../env'
import { createOpenAIEmbeddingClient, type EmbeddingClient } from './embedding-client'

export type IngestServices = {
  embeddingClient: EmbeddingClient
  fetchImpl: typeof fetch
  env: ReturnType<typeof parseAgentEnv>
}

export function createIngestServices(bindings: AgentBindings): IngestServices {
  const env = parseAgentEnv(bindings)

  return {
    embeddingClient: createOpenAIEmbeddingClient(bindings.OPENAI_API_KEY),
    fetchImpl: fetch,
    env,
  }
}
