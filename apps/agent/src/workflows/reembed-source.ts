import type {
  AgencyId,
  IngestSourceInput,
  ReembedSourceInput,
  ReembedSourceOutput,
} from '@experiment-memory/contracts'
import {
  ReembedSourceInputSchema,
  ReembedSourceOutputSchema,
} from '@experiment-memory/contracts'
import { createDatabase, withAgencyTransaction } from '@experiment-memory/database'
import { defineAgent, defineWorkflow } from '@flue/runtime'
import type { WorkflowRouteHandler, WorkflowRunsHandler } from '@flue/runtime'
import { env } from 'cloudflare:workers'

import type { AgentBindings } from '../app'
import { createIngestServices } from '../services/deps'
import { EXTRACTION_MODEL } from '../services/model-config'
import { ReembeddingScopeError, reembedSource } from '../services/reembedding'
import { createWorkflowAuth } from './workflow-auth'

export async function runReembedSource(
  bindings: AgentBindings,
  input: ReembedSourceInput,
): Promise<ReembedSourceOutput> {
  const services = createIngestServices(bindings)
  const db = createDatabase(bindings.DATABASE_URL)

  try {
    const result = await withAgencyTransaction(db, input.agencyId, async (tx) =>
      reembedSource(tx, services.embeddingClient, input.agencyId, input.sourceId),
    )

    if (result.status === 'needs_embedding') {
      return {
        status: 'needs_embedding',
        sourceId: input.sourceId,
        embeddedPassageCount: result.embeddedPassageCount,
        embeddedExperimentCount: result.embeddedExperimentCount,
        failureCategory: result.failureCategory ?? 'embedding_failed',
        message: result.message ?? 'Embedding recovery incomplete',
      }
    }

    return {
      status: 'ready',
      sourceId: input.sourceId,
      embeddedPassageCount: result.embeddedPassageCount,
      embeddedExperimentCount: result.embeddedExperimentCount,
    }
  } catch (error) {
    if (error instanceof ReembeddingScopeError) {
      return {
        status: 'failed',
        sourceId: input.sourceId,
        failureCategory: 'agency_scope_violation',
        message: error.message,
        retryable: false,
      }
    }

    const message = error instanceof Error ? error.message : 'Re-embedding failed'
    return {
      status: 'failed',
      sourceId: input.sourceId,
      failureCategory: 'embedding_failed',
      message,
      retryable: true,
    }
  }
}

const workflow = defineWorkflow({
  agent: defineAgent(() => ({ model: EXTRACTION_MODEL })),
  input: ReembedSourceInputSchema,
  output: ReembedSourceOutputSchema,
  async run({ input, log }) {
    log.info('Recovering stale embeddings', {
      agencyId: input.agencyId,
      sourceId: input.sourceId,
    })
    return runReembedSource(env as AgentBindings, input)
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
