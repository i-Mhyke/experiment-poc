import type {
  AgencyId,
  CompletenessFlags,
  ConfidenceLabel,
  ExperimentCandidate,
  ExperimentStatus,
  SourceId,
} from '@experiment-memory/contracts'
import { ExperimentCandidateSchema } from '@experiment-memory/contracts'
import {
  funnelStageFromCanonical,
  listAliasPhrases,
  METRIC_ALIASES,
  normalizeEvidenceText,
  scoreCompleteness,
  scoreConfidence,
  validateCandidateEvidence,
} from '@experiment-memory/memory'
import * as v from 'valibot'

import type { PassageForExtraction, StructuredPrompt } from './extraction'
import { NORMALIZATION_MODEL } from './model-config'

export type NormalizationContext = {
  agencyId: AgencyId
  sourceId: SourceId
  clientName: string
}

export type NormalizationDeps = {
  prompt: StructuredPrompt
  systemPrompt: string
  model?: string
}

export type NormalizedCandidate = ExperimentCandidate & {
  status: ExperimentStatus
  completenessFlags: CompletenessFlags
  completenessScore: number
  confidenceLabel: ConfidenceLabel
  confidenceReasons: string[]
}

const CandidateArraySchema = v.array(ExperimentCandidateSchema)

export function resolveTaxonomyAliases(candidate: ExperimentCandidate): ExperimentCandidate {
  const metricNames = candidate.metrics.map((metric) => resolveAlias(metric.name, METRIC_ALIASES))
  const funnelStages = [...candidate.funnelStages]

  for (const metricName of metricNames) {
    const stage = funnelStageFromCanonical(metricName)
    if (stage && !funnelStages.includes(stage)) {
      funnelStages.push(stage)
    }
  }

  return {
    ...candidate,
    metrics: candidate.metrics.map((metric, index) => ({
      ...metric,
      name: metricNames[index] ?? metric.name,
    })),
    funnelStages,
  }
}

function resolveAlias(value: string, aliasMap: typeof METRIC_ALIASES): string {
  const normalized = normalizeEvidenceText(value)
  for (const { canonical, phrase } of listAliasPhrases(aliasMap)) {
    if (normalized === normalizeEvidenceText(phrase)) {
      return canonical
    }
  }
  return value
}

export function collapseDuplicateCandidates(
  candidates: ExperimentCandidate[],
): ExperimentCandidate[] {
  const seen = new Map<string, ExperimentCandidate>()

  for (const candidate of candidates) {
    const fingerprint = [
      candidate.recordType,
      candidate.intervention?.trim().toLowerCase() ?? '',
      candidate.metrics
        .map((metric) => metric.name.trim().toLowerCase())
        .sort()
        .join('|'),
      candidate.evidence
        .map((anchor) => anchor.passageId)
        .sort()
        .join('|'),
    ].join('::')

    if (!seen.has(fingerprint)) {
      seen.set(fingerprint, candidate)
    }
  }

  return [...seen.values()]
}

export function scoreAndValidateCandidate(
  candidate: ExperimentCandidate,
  passages: PassageForExtraction[],
): NormalizedCandidate {
  const validation = validateCandidateEvidence(candidate, passages)
  const completeness = scoreCompleteness(candidate)
  const confidence = scoreConfidence(candidate, completeness)

  const hasHardEvidenceFailure = validation.issues.some(
    (issue) =>
      issue.code === 'passage_not_found' ||
      issue.code === 'excerpt_not_found' ||
      issue.code === 'number_not_found',
  )

  let status: ExperimentStatus = 'ready'
  if (hasHardEvidenceFailure) {
    status = 'rejected'
  } else if (validation.needsReview) {
    status = 'needs_review'
  }

  if (
    (candidate.recordType === 'experiment' || candidate.recordType === 'intervention') &&
    !candidate.intervention?.trim()
  ) {
    status = status === 'rejected' ? 'rejected' : 'needs_review'
  }

  return {
    ...candidate,
    status,
    completenessFlags: completeness.flags,
    completenessScore: completeness.presentCount,
    confidenceLabel: confidence.label,
    confidenceReasons: [
      ...confidence.reasons,
      ...validation.issues.map((issue) => issue.message),
    ],
  }
}

export async function normalizeCandidates(
  deps: NormalizationDeps,
  context: NormalizationContext,
  candidates: ExperimentCandidate[],
  passages: PassageForExtraction[],
): Promise<NormalizedCandidate[]> {
  const aliasResolved = candidates.map((candidate) => resolveTaxonomyAliases(candidate))
  const unresolved = aliasResolved.filter((candidate) => needsModelNormalization(candidate))

  let modelNormalized = aliasResolved
  if (unresolved.length > 0) {
    const message = [
      deps.systemPrompt,
      '',
      `Agency ID: ${context.agencyId}`,
      `Source ID: ${context.sourceId}`,
      `Client: ${context.clientName}`,
      '',
      'Normalize only the candidates below:',
      JSON.stringify(unresolved, null, 2),
    ].join('\n')

    const response = await deps.prompt(message, {
      result: CandidateArraySchema,
      model: deps.model ?? NORMALIZATION_MODEL,
    })
    const normalizedByIntervention = new Map(
      response.data.map((candidate) => [candidate.intervention ?? '', candidate]),
    )

    modelNormalized = aliasResolved.map((candidate) => {
      if (!needsModelNormalization(candidate)) {
        return candidate
      }
      return normalizedByIntervention.get(candidate.intervention ?? '') ?? candidate
    })
  }

  const deduped = collapseDuplicateCandidates(modelNormalized)
  return deduped.map((candidate) => scoreAndValidateCandidate(candidate, passages))
}

function needsModelNormalization(candidate: ExperimentCandidate): boolean {
  return candidate.metrics.some((metric) => metric.name.trim().includes(' '))
}
