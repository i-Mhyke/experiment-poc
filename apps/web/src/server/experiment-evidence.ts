import * as v from 'valibot'

import { AgencyIdSchema, ExperimentIdSchema } from '@experiment-memory/contracts'
import {
  getExperimentDetail,
  getExperimentsByIds,
  getRelatedExperiments,
  withAgencyTransaction,
} from '@experiment-memory/database'

import { getDatabase } from './db'

export type EvidenceItem = {
  evidenceId: string
  passageId: string
  sourceLabel: string
  sourceUrl: string | null
  sourceFilename: string | null
  excerpt: string
  passageText: string
  factType: 'reported' | 'derived' | 'inferred'
  confidence: string
  locator: string | null
  claimField: string
}

export type RelatedExperimentItem = {
  experimentId: string
  title: string
  relation: string
  sharedLabel: string
}

export async function loadExperimentEvidence(
  agencyId: string,
  experimentId: string,
): Promise<{
  reported: EvidenceItem[]
  derived: EvidenceItem[]
  inferred: EvidenceItem[]
  related: RelatedExperimentItem[]
} | null> {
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

    const mapEvidence = (
      evidenceType: EvidenceItem['factType'],
    ): EvidenceItem[] =>
      detail.evidence
        .filter((item) => item.evidenceType === evidenceType)
        .map((item) => ({
          evidenceId: item.evidenceId,
          passageId: item.passageId,
          sourceLabel: item.sourceTitle ?? 'Source',
          sourceUrl: null,
          sourceFilename: item.sourceTitle,
          excerpt: item.excerpt,
          passageText: item.passageText,
          factType: evidenceType,
          confidence: detail.confidenceLabel,
          locator: item.locationLabel,
          claimField: item.claimField,
        }))

    const relatedRows = await getRelatedExperiments(
      tx,
      parsedAgency.output,
      parsedExperiment.output,
      6,
    )
    const relatedExperiments = await getExperimentsByIds(
      tx,
      relatedRows.map((row) => row.experimentId),
    )
    const titleById = new Map(
      relatedExperiments.map((row) => [
        row.id,
        row.problem?.trim() || row.hypothesis?.trim() || 'Untitled experiment',
      ]),
    )

    return {
      reported: mapEvidence('reported'),
      derived: mapEvidence('derived'),
      inferred: mapEvidence('inferred'),
      related: relatedRows.map((row) => ({
        experimentId: row.experimentId,
        title: titleById.get(row.experimentId) ?? 'Related experiment',
        relation: row.relation,
        sharedLabel: row.sharedLabel,
      })),
    }
  })
}
