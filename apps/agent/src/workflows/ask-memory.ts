import type { AgencyId, AskMemoryInput, AskMemoryOutput } from '@experiment-memory/contracts'
import { AskMemoryInputSchema, AskMemoryOutputSchema } from '@experiment-memory/contracts'
import { createDatabase, withAgencyTransaction } from '@experiment-memory/database'
import { defineAgent, defineWorkflow } from '@flue/runtime'
import type { WorkflowRouteHandler, WorkflowRunsHandler } from '@flue/runtime'
import { env } from 'cloudflare:workers'

import synthesizeAnswerPrompt from '../prompts/synthesize-answer.md?raw'
import type { AgentBindings } from '../app'
import {
  buildEvidencePacket,
  synthesizeAnswer,
} from '../services/answering'
import { createIngestServices } from '../services/deps'
import { createSessionPrompt } from '../services/extraction'
import { SYNTHESIS_MODEL } from '../services/model-config'
import { createWorkflowAuth } from './workflow-auth'

export async function runAskMemory(
  bindings: AgentBindings,
  input: AskMemoryInput,
  harness: Parameters<Parameters<typeof defineWorkflow>[0]['run']>[0]['harness'],
): Promise<AskMemoryOutput> {
  const services = createIngestServices(bindings)
  const db = createDatabase(bindings.DATABASE_URL)

  const packet = await withAgencyTransaction(db, input.agencyId, async (tx) =>
    buildEvidencePacket(tx, input.agencyId, input.question, services.embeddingClient),
  )

  const session = await harness.session('synthesis')
  return synthesizeAnswer(
    {
      prompt: createSessionPrompt(session),
      systemPrompt: synthesizeAnswerPrompt,
      embeddingClient: services.embeddingClient,
      model: services.env.synthesisModel ?? SYNTHESIS_MODEL,
    },
    packet,
  )
}

const workflow = defineWorkflow({
  agent: defineAgent(() => ({ model: SYNTHESIS_MODEL })),
  input: AskMemoryInputSchema,
  output: AskMemoryOutputSchema,
  async run({ harness, input, log }) {
    log.info('Answering memory question', { agencyId: input.agencyId })
    return runAskMemory(env as AgentBindings, input, harness)
  },
})

export default workflow

export const route: WorkflowRouteHandler = async (context, next) => {
  const auth = createWorkflowAuth(context.env as AgentBindings)
  return auth.route(context, next)
}

export const runs: WorkflowRunsHandler = async (context, next) => {
  const auth = createWorkflowAuth(context.env as AgentBindings)
  return auth.runs(context, next)
}
