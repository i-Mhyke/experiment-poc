import type { AgencyId, ExperimentCandidate, SourceId } from '@experiment-memory/contracts'
import { ExperimentCandidateSchema } from '@experiment-memory/contracts'
import type { FlueSession } from '@flue/runtime'
import * as v from 'valibot'

import {
  EXTRACTION_MODEL,
  MAX_EXTRACTION_CHARS,
  MAX_EXTRACTION_PASSAGES,
} from './model-config'

export type PassageForExtraction = {
  passageId: string
  locationLabel: string | null
  passageText: string
}

export type ExtractionContext = {
  agencyId: AgencyId
  sourceId: SourceId
  clientName: string
}

export type StructuredPrompt = <S extends v.GenericSchema>(
  text: string,
  options: { result: S; model?: string },
) => Promise<{ data: v.InferOutput<S> }>

export type ExtractionDeps = {
  prompt: StructuredPrompt
  systemPrompt: string
  model?: string
}

const CandidateArraySchema = v.array(ExperimentCandidateSchema)

export function batchPassages(passages: PassageForExtraction[]): PassageForExtraction[][] {
  const batches: PassageForExtraction[][] = []
  let current: PassageForExtraction[] = []
  let currentChars = 0

  for (const passage of passages) {
    const passageChars = passage.passageText.length
    const wouldExceedPassages = current.length >= MAX_EXTRACTION_PASSAGES
    const wouldExceedChars =
      current.length > 0 && currentChars + passageChars > MAX_EXTRACTION_CHARS

    if (wouldExceedPassages || wouldExceedChars) {
      batches.push(current)
      current = []
      currentChars = 0
    }

    current.push(passage)
    currentChars += passageChars
  }

  if (current.length > 0) {
    batches.push(current)
  }

  return batches
}

function buildExtractionMessage(
  context: ExtractionContext,
  passages: PassageForExtraction[],
): string {
  const passageBlock = passages
    .map(
      (passage) =>
        `Passage ${passage.passageId} (${passage.locationLabel ?? 'unknown'}):\n${passage.passageText}`,
    )
    .join('\n\n')

  return [
    `Agency ID: ${context.agencyId}`,
    `Source ID: ${context.sourceId}`,
    `Client: ${context.clientName}`,
    '',
    passageBlock,
  ].join('\n')
}

async function promptWithRepair(
  deps: ExtractionDeps,
  message: string,
): Promise<ExperimentCandidate[]> {
  try {
    const response = await deps.prompt(message, {
      result: CandidateArraySchema,
      model: deps.model ?? EXTRACTION_MODEL,
    })
    return response.data
  } catch (error) {
    const issues = formatValidationIssues(error)
    const repairMessage = [
      'The previous structured output failed validation.',
      'Fix only the validation issues listed below.',
      'Return the corrected JSON array.',
      '',
      `Validation issues:\n${issues}`,
    ].join('\n')

    try {
      const repaired = await deps.prompt(repairMessage, {
        result: CandidateArraySchema,
        model: deps.model ?? EXTRACTION_MODEL,
      })
      return repaired.data
    } catch (repairError) {
      throw new ExtractionValidationError(formatValidationIssues(repairError))
    }
  }
}

function formatValidationIssues(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }
  return 'Unknown validation error'
}

export class ExtractionValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ExtractionValidationError'
  }
}

export async function extractLiteralCandidates(
  deps: ExtractionDeps,
  context: ExtractionContext,
  passages: PassageForExtraction[],
): Promise<ExperimentCandidate[]> {
  if (passages.length === 0) {
    return []
  }

  const candidates: ExperimentCandidate[] = []

  for (const batch of batchPassages(passages)) {
    const message = `${deps.systemPrompt}\n\n${buildExtractionMessage(context, batch)}`
    const batchCandidates = await promptWithRepair(deps, message)
    candidates.push(...batchCandidates)
  }

  return candidates
}

export function createSessionPrompt(session: FlueSession): StructuredPrompt {
  return async (text, options) => {
    const response = await session.prompt(text, options)
    return { data: response.data }
  }
}

export function assertPassageIdsBelongToSource(
  passages: PassageForExtraction[],
  candidates: ExperimentCandidate[],
): void {
  const allowed = new Set(passages.map((passage) => passage.passageId))

  for (const candidate of candidates) {
    for (const anchor of candidate.evidence) {
      if (!allowed.has(anchor.passageId)) {
        throw new ExtractionValidationError(`Unknown passage ID ${anchor.passageId}`)
      }
    }
    for (const metric of candidate.metrics) {
      for (const anchor of metric.evidence) {
        if (!allowed.has(anchor.passageId)) {
          throw new ExtractionValidationError(`Unknown passage ID ${anchor.passageId}`)
        }
      }
    }
  }
}
