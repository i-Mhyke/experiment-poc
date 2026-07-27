import type { CandidateScore, ConfidenceLabel, ExperimentId } from '@experiment-memory/contracts'
import { RETRIEVAL_WEIGHTS } from '@experiment-memory/contracts'

export type RetrievalLaneCandidate = {
  experimentId: ExperimentId
  semanticScore?: number | null
  fullTextScore?: number | null
  taxonomyGraphScore?: number | null
  confidenceLabel?: ConfidenceLabel | null
  completenessScore?: number | null
  retrievalReason?: string
}

export type RankedCandidate = CandidateScore

const CONFIDENCE_ORDER: Record<ConfidenceLabel, number> = {
  high: 3,
  medium: 2,
  low: 1,
}

export function normalizeFullTextScores(
  candidates: RetrievalLaneCandidate[],
): Map<string, number> {
  const scores = new Map<string, number>()
  const max = Math.max(
    0,
    ...candidates.map((candidate) => candidate.fullTextScore ?? 0),
  )

  for (const candidate of candidates) {
    const raw = candidate.fullTextScore ?? 0
    scores.set(candidate.experimentId, max === 0 ? 0 : raw / max)
  }

  return scores
}

export function mergeCandidates(
  lanes: RetrievalLaneCandidate[][],
  limit = 12,
): RankedCandidate[] {
  const merged = new Map<string, RetrievalLaneCandidate>()

  for (const lane of lanes) {
    for (const candidate of lane) {
      const existing = merged.get(candidate.experimentId)
      merged.set(candidate.experimentId, {
        experimentId: candidate.experimentId,
        semanticScore: Math.max(existing?.semanticScore ?? 0, candidate.semanticScore ?? 0),
        fullTextScore: Math.max(existing?.fullTextScore ?? 0, candidate.fullTextScore ?? 0),
        taxonomyGraphScore: Math.max(
          existing?.taxonomyGraphScore ?? 0,
          candidate.taxonomyGraphScore ?? 0,
        ),
        confidenceLabel: existing?.confidenceLabel ?? candidate.confidenceLabel ?? 'low',
        completenessScore:
          existing?.completenessScore ?? candidate.completenessScore ?? 0,
        retrievalReason:
          candidate.retrievalReason ?? existing?.retrievalReason ?? 'matched candidate',
      })
    }
  }

  const fullTextNormalized = normalizeFullTextScores([...merged.values()])

  const ranked = [...merged.values()]
    .map((candidate) => {
      const semanticScore = candidate.semanticScore ?? 0
      const fullTextScore = fullTextNormalized.get(candidate.experimentId) ?? 0
      const taxonomyGraphScore = candidate.taxonomyGraphScore ?? 0
      const finalScore =
        RETRIEVAL_WEIGHTS.semantic * semanticScore +
        RETRIEVAL_WEIGHTS.fullText * fullTextScore +
        RETRIEVAL_WEIGHTS.taxonomyGraph * taxonomyGraphScore

      return {
        experimentId: candidate.experimentId,
        semanticScore,
        fullTextScore,
        taxonomyGraphScore,
        finalScore,
        rank: 0,
        retrievalReason: candidate.retrievalReason ?? 'matched candidate',
        confidenceLabel: candidate.confidenceLabel ?? 'low',
        completenessScore: candidate.completenessScore ?? 0,
      }
    })
    .sort((left, right) => {
      if (right.finalScore !== left.finalScore) {
        return right.finalScore - left.finalScore
      }

      const confidenceDiff =
        CONFIDENCE_ORDER[right.confidenceLabel] -
        CONFIDENCE_ORDER[left.confidenceLabel]
      if (confidenceDiff !== 0) {
        return confidenceDiff
      }

      if (right.completenessScore !== left.completenessScore) {
        return right.completenessScore - left.completenessScore
      }

      return left.experimentId.localeCompare(right.experimentId)
    })
    .slice(0, limit)
    .map((candidate, index) => ({
      experimentId: candidate.experimentId,
      semanticScore: candidate.semanticScore,
      fullTextScore: candidate.fullTextScore,
      taxonomyGraphScore: candidate.taxonomyGraphScore,
      finalScore: candidate.finalScore,
      rank: index + 1,
      retrievalReason: candidate.retrievalReason,
    }))

  return ranked
}

export function rankCandidates(
  lanes: RetrievalLaneCandidate[][],
  limit = 12,
): RankedCandidate[] {
  return mergeCandidates(lanes, limit)
}
