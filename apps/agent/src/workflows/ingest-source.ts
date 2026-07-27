import type {
  FailureCategory,
  IngestSourceInput,
  IngestSourceOutput,
  IngestionRunId,
} from '@experiment-memory/contracts'
import {
  IngestSourceInputSchema,
  IngestSourceOutputSchema,
} from '@experiment-memory/contracts'
import {
  createDatabase,
  finishIngestionRun,
  getSourceForProcessing,
  startIngestionRun,
  updateSourceCleanedText,
  updateSourceFetchedContent,
  updateSourceStatus,
  withAgencyTransaction,
} from '@experiment-memory/database'
import {
  FetchUrlError,
  fetchPublicHtml,
  prepareSourceForExtraction,
  UnsupportedContentError,
} from '@experiment-memory/memory'
import { defineAgent, defineWorkflow } from '@flue/runtime'
import type { WorkflowRouteHandler, WorkflowRunsHandler } from '@flue/runtime'
import { env } from 'cloudflare:workers'

import extractCroPrompt from '../prompts/extract-cro.md?raw'
import normalizeCroPrompt from '../prompts/normalize-cro.md?raw'
import type { AgentBindings } from '../app'
import { createIngestServices } from '../services/deps'
import {
  assertPassageIdsBelongToSource,
  createSessionPrompt,
  ExtractionValidationError,
  extractLiteralCandidates,
} from '../services/extraction'
import { EXTRACTION_MODEL, NORMALIZATION_MODEL, STAGE_LABELS } from '../services/model-config'
import { normalizeCandidates } from '../services/normalization'
import { persistExtraction } from '../services/persistence'
import { createWorkflowAuth } from './workflow-auth'

export async function runIngestSource(
  bindings: AgentBindings,
  input: IngestSourceInput,
  runId: string,
  harness: Parameters<Parameters<typeof defineWorkflow>[0]['run']>[0]['harness'],
): Promise<IngestSourceOutput> {
  const services = createIngestServices(bindings)
  const db = createDatabase(bindings.DATABASE_URL)

  const ingestionRunId = await withAgencyTransaction(db, input.agencyId, async (tx) =>
    startIngestionRun(tx, input.agencyId, {
      sourceId: input.sourceId,
      flueRunId: runId,
      currentStage: 'loading',
    }),
  )

  const markFailure = async (
    category: FailureCategory,
    message: string,
    retryable: boolean,
  ): Promise<IngestSourceOutput> => {
    await withAgencyTransaction(db, input.agencyId, async (tx) => {
      await finishIngestionRun(tx, ingestionRunId, {
        status: 'failed',
        errorCategory: category,
        errorDetail: message,
      })
      await updateSourceStatus(tx, input.sourceId, 'failed', {
        category,
        detail: message,
      })
    })

    return {
      status: 'failed',
      sourceId: input.sourceId,
      ingestionRunId,
      failureCategory: category,
      message,
      retryable,
    }
  }

  const logStage = async (stage: keyof typeof STAGE_LABELS) => {
    await withAgencyTransaction(db, input.agencyId, async (tx) => {
      await updateSourceStatus(tx, input.sourceId, stageToStatus(stage))
    })
  }

  try {
    const source = await withAgencyTransaction(db, input.agencyId, async (tx) =>
      getSourceForProcessing(tx, input.sourceId),
    )

    if (!source || source.agencyId !== input.agencyId) {
      return markFailure('agency_scope_violation', 'Source is outside agency scope', false)
    }

    await logStage('loading')

    let html = source.rawHtml
    if (source.kind === 'url' && html.trim().length === 0) {
      await logStage('fetching')
      if (!source.originalUrl) {
        return markFailure('invalid_input', 'URL source is missing original URL', false)
      }

      try {
        const fetched = await fetchPublicHtml(source.originalUrl, services.fetchImpl)
        html = fetched.html
        await withAgencyTransaction(db, input.agencyId, async (tx) => {
          await updateSourceFetchedContent(tx, input.sourceId, {
            rawHtml: fetched.html,
            originalUrl: fetched.finalUrl,
            httpStatus: fetched.status,
            contentType: fetched.contentType,
            retrievedAt: fetched.retrievedAt,
            title: source.title,
          })
        })
      } catch (error) {
        if (error instanceof FetchUrlError) {
          return markFailure(error.code, error.message, error.code === 'source_unavailable')
        }
        throw error
      }
    }

    if (html.trim().length === 0) {
      return markFailure('unsupported_content', 'Source has no HTML content', false)
    }

    await logStage('cleaning')
    let prepared
    try {
      prepared = prepareSourceForExtraction(html, {
        sourceId: input.sourceId,
        ...(source.originalUrl ? { url: source.originalUrl } : {}),
      })
    } catch (error) {
      if (error instanceof UnsupportedContentError) {
        return markFailure('unsupported_content', error.message, false)
      }
      throw error
    }

    await withAgencyTransaction(db, input.agencyId, async (tx) => {
      await updateSourceCleanedText(tx, input.sourceId, prepared.document.cleanedText)
    })

    await logStage('segmenting')
    const passagesForExtraction = prepared.passages.map((passage) => ({
      passageId: String(passage.ordinal),
      locationLabel: passage.locationLabel,
      passageText: passage.passageText,
    }))

    const extractionSession = await harness.session('extraction')
    const normalizationSession = await harness.session('normalization')

    await logStage('extracting')
    let candidates
    try {
      candidates = await extractLiteralCandidates(
        {
          prompt: createSessionPrompt(extractionSession),
          systemPrompt: extractCroPrompt,
          model: services.env.extractionModel,
        },
        {
          agencyId: input.agencyId,
          sourceId: input.sourceId,
          clientName: source.clientName,
        },
        passagesForExtraction,
      )
      assertPassageIdsBelongToSource(passagesForExtraction, candidates)
    } catch (error) {
      if (error instanceof ExtractionValidationError) {
        return markFailure('invalid_output', error.message, false)
      }
      throw error
    }

    await logStage('normalizing')
    const normalized = await normalizeCandidates(
      {
        prompt: createSessionPrompt(normalizationSession),
        systemPrompt: normalizeCroPrompt,
        model: services.env.synthesisModel ?? NORMALIZATION_MODEL,
      },
      {
        agencyId: input.agencyId,
        sourceId: input.sourceId,
        clientName: source.clientName,
      },
      candidates,
      passagesForExtraction,
    )

    await logStage('persisting')
    const result = await withAgencyTransaction(db, input.agencyId, async (tx) =>
      persistExtraction(tx, services.embeddingClient, {
        agencyId: input.agencyId,
        sourceId: input.sourceId,
        ingestionRunId,
        flueRunId: runId,
        clientName: source.clientName,
        candidates: normalized,
        passages: prepared.passages.map((passage) => ({
          ordinal: passage.ordinal,
          headingPath: passage.headingPath,
          locationLabel: passage.locationLabel,
          passageText: passage.passageText,
          contentHash: passage.contentHash,
        })),
      }),
    )

    await withAgencyTransaction(db, input.agencyId, async (tx) => {
      await updateSourceStatus(tx, input.sourceId, result.embeddingFailed ? 'needs_embedding' : 'ready')
    })

    if (result.embeddingFailed) {
      return {
        status: 'needs_embedding',
        sourceId: input.sourceId,
        ingestionRunId,
        passageCount: result.passageCount,
        candidateCount: candidates.length,
        experimentCount: result.experimentIds.length,
      }
    }

    return {
      status: 'ready',
      sourceId: input.sourceId,
      ingestionRunId,
      passageCount: result.passageCount,
      candidateCount: candidates.length,
      experimentCount: result.experimentIds.length,
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown ingestion failure'
    return markFailure('database_failed', message, true)
  }
}

function stageToStatus(stage: keyof typeof STAGE_LABELS) {
  switch (stage) {
    case 'loading':
      return 'received' as const
    case 'fetching':
    case 'cleaning':
      return 'cleaning' as const
    case 'segmenting':
    case 'extracting':
      return 'extracting' as const
    case 'normalizing':
      return 'normalizing' as const
    case 'persisting':
      return 'embedding' as const
    default:
      return 'extracting' as const
  }
}

const workflow = defineWorkflow({
  agent: defineAgent(() => ({ model: EXTRACTION_MODEL })),
  input: IngestSourceInputSchema,
  output: IngestSourceOutputSchema,
  async run({ harness, input, log }) {
    const runId = harness.name
    log.info(STAGE_LABELS.loading, { sourceId: input.sourceId, agencyId: input.agencyId })
    return runIngestSource(env as AgentBindings, input, runId, harness)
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
