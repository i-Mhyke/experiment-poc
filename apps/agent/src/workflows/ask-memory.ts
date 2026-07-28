import type { AgencyId, AskMemoryInput, AskMemoryOutput } from '@experiment-memory/contracts'
import { AskMemoryInputSchema, AskMemoryOutputSchema } from '@experiment-memory/contracts'
import {
  createDatabase,
  createMemoryQuery,
  withAgencyTransaction,
} from '@experiment-memory/database'
import { defineAgent, defineWorkflow } from '@flue/runtime'
import type { WorkflowRouteHandler, WorkflowRunsHandler } from '@flue/runtime'
import { env } from 'cloudflare:workers'

import synthesizeAnswerPrompt from '../prompts/synthesize-answer.md?raw'
import type { AgentBindings } from '../app'
import {
  persistAnswerResult,
  persistRetrievalResult,
  retrieveAndBuildEvidencePacket,
  RETRIEVAL_VERSION,
  synthesizeAnswer,
} from '../services/answering'
import { createIngestServices } from '../services/deps'
import { createSessionPrompt } from '../services/extraction'
import { SYNTHESIS_MODEL } from '../services/model-config'
import { createWorkflowAuth } from './workflow-auth'

export async function runAskMemory(
  bindings: AgentBindings,
  input: AskMemoryInput,
  runId: string,
  harness: Parameters<Parameters<typeof defineWorkflow>[0]['run']>[0]['harness'],
): Promise<AskMemoryOutput> {
  const services = createIngestServices(bindings)
  const db = createDatabase(bindings.DATABASE_URL)
  const [queryVector] = await services.embeddingClient.embed([input.question])

  const { queryId, packet } = await withAgencyTransaction(
    db,
    input.agencyId,
    async (tx) => {
      const retrieval = await retrieveAndBuildEvidencePacket(
        tx,
        input.agencyId,
        input.question,
        queryVector ?? null,
      )

      const queryId = await createMemoryQuery(tx, input.agencyId, {
        flueRunId: runId,
        question: input.question,
        detectedConcepts: retrieval.analysis.concepts.map((concept) => concept.canonical),
        retrievalConfigVersion: RETRIEVAL_VERSION,
      })

      await persistRetrievalResult(tx, input.agencyId, queryId, retrieval.rankedCandidates)

      return {
        queryId,
        packet: retrieval.packet,
      }
    },
  )

  const session = await harness.session('synthesis')
  const output = await synthesizeAnswer(
    {
      prompt: createSessionPrompt(session),
      systemPrompt: synthesizeAnswerPrompt,
      embeddingClient: services.embeddingClient,
      model: services.env.synthesisModel ?? SYNTHESIS_MODEL,
    },
    packet,
  )

  await withAgencyTransaction(db, input.agencyId as AgencyId, async (tx) => {
    await persistAnswerResult(tx, input.agencyId, queryId, output)
  })

  return output
}

const workflow = defineWorkflow({
  agent: defineAgent(() => ({ model: SYNTHESIS_MODEL })),
  input: AskMemoryInputSchema,
  output: AskMemoryOutputSchema,
  async run({ harness, input, log }) {
    const runId = harness.name
    log.info('Answering memory question', { agencyId: input.agencyId })
    return runAskMemory(env as AgentBindings, input, runId, harness)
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
