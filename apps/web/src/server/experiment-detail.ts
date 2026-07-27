import * as v from 'valibot'

import {
  AgencyIdSchema,
  ExperimentIdSchema,
  type ExperimentStatus,
} from '@experiment-memory/contracts'
import { getExperimentDetail, getSourceForProcessing, withAgencyTransaction } from '@experiment-memory/database'

import { getDatabase } from './db'

export type ExperimentDetailData = {
  experiment: {
    id: string
    title: string
    hypothesis: string | null
    intervention: string | null
    reportedResult: string | null
    status: ExperimentStatus
    confidenceLabel: string
    completenessScore: number
    clientName: string
    problem: string | null
    variablesChanged: string | null
    baselineContext: string | null
    duration: string | null
    sampleSize: string | null
    confidenceReasons: string[]
  }
  variants: Array<{ label: string; description: string | null }>
  outcomes: Array<{
    metric: string
    direction: string
    reportedChange: string | null
    evidenceType: string
  }>
  metrics: Array<{
    name: string
    direction: string
    baselineValue: string | null
    resultValue: string | null
  }>
  taxonomy: Array<{ type: string; label: string; relation: string }>
  sources: Array<{ sourceId: string; title: string; url: string | null; filename: string | null }>
}

export async function loadExperimentDetail(
  agencyId: string,
  experimentId: string,
): Promise<ExperimentDetailData | null> {
  const parsedAgency = v.safeParse(AgencyIdSchema, agencyId)
  const parsedExperiment = v.safeParse(ExperimentIdSchema, experimentId)
  if (!parsedAgency.success || !parsedExperiment.success) {
    return null
  }

  const db = getDatabase()
  return withAgencyTransaction(db, parsedAgency.output, async (tx) => {
    const detail = await getExperimentDetail(tx, parsedExperiment.output)
    if (!detail) {
      return null
    }

    const sourceRow = await getSourceForProcessing(tx, detail.sourceId)

    return {
      experiment: {
        id: detail.id,
        title:
          detail.problem?.trim() ||
          detail.hypothesis?.trim() ||
          'Untitled experiment',
        hypothesis: detail.hypothesis,
        intervention: detail.intervention,
        reportedResult: detail.reportedResult,
        status: detail.status,
        confidenceLabel: detail.confidenceLabel,
        completenessScore: detail.completenessScore,
        clientName: detail.clientName,
        problem: detail.problem,
        variablesChanged: detail.variablesChanged,
        baselineContext: detail.baselineContext,
        duration: detail.duration,
        sampleSize: detail.sampleSize,
        confidenceReasons: detail.confidenceReasons,
      },
      variants: detail.intervention
        ? [{ label: 'Intervention', description: detail.intervention }]
        : [],
      outcomes: detail.metrics.map((metric) => ({
        metric: metric.displayName,
        direction: metric.direction,
        reportedChange: metric.reportedChange,
        evidenceType: metric.evidenceType,
      })),
      metrics: detail.metrics.map((metric) => ({
        name: metric.displayName,
        direction: metric.direction,
        baselineValue: metric.baselineValue,
        resultValue: metric.resultValue,
      })),
      taxonomy: detail.concepts.map((concept) => ({
        type: concept.conceptType,
        label: concept.displayName,
        relation: concept.relation,
      })),
      sources: sourceRow
        ? [
            {
              sourceId: sourceRow.id,
              title: sourceRow.title ?? 'Imported source',
              url: sourceRow.originalUrl,
              filename: sourceRow.title,
            },
          ]
        : [],
    }
  })
}
