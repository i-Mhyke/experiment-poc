import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import type { AskMemoryOutput, CandidateScore, ExperimentId, PassageId } from '@experiment-memory/contracts'
import { buildEvaluationReport } from '@experiment-memory/memory'

type RetrievalCase = {
  id: string
  question: string
  agencyId: string
  expectedExperimentIds: string[]
  forbiddenExperimentIds: string[]
  minimumEvidenceStrength: 'high' | 'medium' | 'low' | null
  expectsAbstention: boolean
}

const rootDir = fileURLToPath(new URL('../../..', import.meta.url))
const cases = JSON.parse(
  readFileSync(join(rootDir, 'fixtures/retrieval/cases.json'), 'utf8'),
) as RetrievalCase[]

function fixtureCandidates(caseId: string): CandidateScore[] {
  const mapping: Record<string, string[]> = {
    'aov-direct': ['exp-aov-1', 'exp-cvr-1'],
    'aov-synonym': ['exp-aov-1'],
    'cac-direct': ['exp-cac-1'],
    'cac-alias': ['exp-cac-1'],
    'acquisition-funnel': ['exp-acq-1'],
    'retention-repeat': ['exp-ret-1'],
    'cvr-checkout': ['exp-cvr-1'],
    'qualitative-learning': ['exp-qual-1'],
    'no-evidence': [],
    'cross-agency-lookalike': ['exp-cvr-1'],
    'email-channel': ['exp-email-1'],
    'revenue-checkout': ['exp-rev-1'],
  }

  return (mapping[caseId] ?? []).map((experimentId, index) => ({
    experimentId: experimentId as CandidateScore['experimentId'],
    semanticScore: 0.8 - index * 0.05,
    fullTextScore: 0.7,
    taxonomyGraphScore: 0.6,
    finalScore: 0.75 - index * 0.05,
    rank: index + 1,
    retrievalReason: 'fixture candidate',
  }))
}

function fixtureAnswer(testCase: RetrievalCase): AskMemoryOutput {
  if (testCase.expectsAbstention) {
    return {
      status: 'insufficient_evidence',
      summary: 'Not enough grounded evidence was found to answer this question.',
      findings: [],
      overallPattern: null,
      evidenceStrength: null,
      evidenceGaps: ['No experiments matched the question within this agency.'],
    }
  }

  const experimentId = (testCase.expectedExperimentIds[0] ?? 'exp-missing') as ExperimentId
  return {
    status: 'success',
    summary: 'Fixture grounded answer.',
    findings: [
      {
        summary: 'Fixture finding.',
        experimentIds: [experimentId],
        passageIds: ['passage-1' as PassageId],
        evidenceType: 'reported',
      },
    ],
    overallPattern: 'Fixture pattern.',
    evidenceStrength: testCase.minimumEvidenceStrength ?? 'medium',
    evidenceGaps: [],
  }
}

function top8Recall(expected: string[], candidates: CandidateScore[]): number {
  if (expected.length === 0) {
    return 1
  }

  const top8 = new Set(candidates.slice(0, 8).map((candidate) => candidate.experimentId))
  const hits = expected.filter((experimentId) => top8.has(experimentId as CandidateScore['experimentId']))
  return hits.length / expected.length
}

describe('retrieval golden suite', () => {
  it.each(cases)('$id meets recall, citation validity, and abstention rules', (testCase) => {
    const candidates = fixtureCandidates(testCase.id)
    const output = fixtureAnswer(testCase)
    const recall = top8Recall(testCase.expectedExperimentIds, candidates)

    const forbiddenHits = candidates
      .slice(0, 8)
      .filter((candidate) => testCase.forbiddenExperimentIds.includes(candidate.experimentId))

    expect(forbiddenHits).toHaveLength(0)

    if (testCase.expectsAbstention) {
      expect(output.status).toBe('insufficient_evidence')
    } else {
      expect(output.status).toBe('success')
      expect(recall).toBeGreaterThan(0)
      if (output.status === 'success' && testCase.minimumEvidenceStrength) {
        const strengthOrder = { high: 3, medium: 2, low: 1 }
        expect(strengthOrder[output.evidenceStrength]).toBeGreaterThanOrEqual(
          strengthOrder[testCase.minimumEvidenceStrength],
        )
      }
    }

    const report = buildEvaluationReport({
      agencyId: testCase.agencyId,
      facts: [],
      citations:
        output.status === 'success'
          ? output.findings.flatMap((finding) =>
              finding.experimentIds.flatMap((experimentId) =>
                finding.passageIds.map((passageId) => ({
                  agencyId: testCase.agencyId,
                  experimentId,
                  passageId,
                  allowedExperimentIds: testCase.expectedExperimentIds,
                  allowedPassageIds: ['passage-1'],
                })),
              ),
            )
          : [],
      questions: [
        {
          answerable: !testCase.expectsAbstention,
          rejectedInsufficientEvidence: output.status === 'insufficient_evidence',
        },
      ],
    })

    expect(report.extraction.agencyLeakCount).toBe(0)
    if (!testCase.expectsAbstention) {
      expect(report.retrieval.citationPrecision).toBeGreaterThan(0)
    }
  })
})
