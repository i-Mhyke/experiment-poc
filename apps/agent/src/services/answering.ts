import type {
  AgencyId,
  AskMemoryOutput,
  CandidateScore,
  ExperimentId,
  PassageId,
  QueryId,
} from '@experiment-memory/contracts'
import {
  AskMemoryOutputSchema,
  type AnswerFinding,
} from '@experiment-memory/contracts'
import type { AgencyTx } from '@experiment-memory/database'
import {
  finalizeMemoryQuery,
  getExperimentDetail,
  saveQueryCandidates,
  saveQueryCitations,
  searchPassagesFullText,
  searchPassagesSemantic,
} from '@experiment-memory/database'
import { analyzeQuery } from '@experiment-memory/memory'

import type { EmbeddingClient } from './embedding-client'
import type { StructuredPrompt } from './extraction'
import { RETRIEVAL_CONFIG_VERSION, SYNTHESIS_MODEL } from './model-config'
import { retrieveCandidates } from './retrieval'

export type EvidencePacketExperiment = {
  experimentId: ExperimentId
  summary: string
  problem: string | null
  intervention: string | null
  reportedResult: string | null
  evidenceType: 'reported' | 'derived' | 'inferred'
  passageIds: PassageId[]
}

export type EvidencePacketPassage = {
  passageId: PassageId
  excerpt: string
  locationLabel: string | null
}

export type EvidencePacket = {
  question: string
  experiments: EvidencePacketExperiment[]
  passages: EvidencePacketPassage[]
}

export type AnsweringDeps = {
  prompt: StructuredPrompt
  systemPrompt: string
  embeddingClient: EmbeddingClient
  model?: string
}

export type RetrievalResult = {
  analysis: ReturnType<typeof analyzeQuery>
  rankedCandidates: CandidateScore[]
  packet: EvidencePacket
}

const MAX_EXPERIMENTS = 8
const MAX_PASSAGES = 12

export async function retrieveAndBuildEvidencePacket(
  tx: AgencyTx,
  agencyId: AgencyId,
  question: string,
  embeddingClient: EmbeddingClient,
): Promise<RetrievalResult> {
  const analysis = analyzeQuery(question)
  const [queryVector] = await embeddingClient.embed([question])
  const rankedCandidates = await retrieveCandidates(
    tx,
    agencyId,
    analysis,
    queryVector ?? null,
  )

  const selectedExperimentIds = rankedCandidates
    .slice(0, MAX_EXPERIMENTS)
    .map((candidate) => candidate.experimentId)

  const passageSemantic = queryVector
    ? await searchPassagesSemantic(tx, agencyId, queryVector, MAX_PASSAGES)
    : []
  const passageFullText = await searchPassagesFullText(
    tx,
    agencyId,
    analysis.fullTextQuery,
    MAX_PASSAGES,
  )

  const passageScores = new Map<string, number>()
  for (const row of [...passageSemantic, ...passageFullText]) {
    passageScores.set(row.passageId, Math.max(passageScores.get(row.passageId) ?? 0, row.score))
  }

  const selectedPassageIds = [...passageScores.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, MAX_PASSAGES)
    .map(([passageId]) => passageId as PassageId)

  const experiments: EvidencePacketExperiment[] = []
  for (const experimentId of selectedExperimentIds) {
    const detail = await getExperimentDetail(tx, experimentId)
    if (!detail) {
      continue
    }

    experiments.push({
      experimentId: detail.id,
      summary: [detail.problem, detail.intervention, detail.reportedResult]
        .filter(Boolean)
        .join(' — '),
      problem: detail.problem,
      intervention: detail.intervention,
      reportedResult: detail.reportedResult,
      evidenceType: detail.evidenceType,
      passageIds: detail.evidence.map((anchor) => anchor.passageId as PassageId),
    })
  }

  const passages: EvidencePacketPassage[] = []
  for (const experiment of experiments) {
    const detail = await getExperimentDetail(tx, experiment.experimentId)
    if (!detail) {
      continue
    }

    for (const anchor of detail.evidence) {
      if (
        selectedPassageIds.includes(anchor.passageId as PassageId) &&
        !passages.some((passage) => passage.passageId === anchor.passageId)
      ) {
        passages.push({
          passageId: anchor.passageId as PassageId,
          excerpt: anchor.excerpt,
          locationLabel: anchor.locationLabel,
        })
      }
    }
  }

  return {
    analysis,
    rankedCandidates,
    packet: {
      question,
      experiments,
      passages,
    },
  }
}

export function validateAnswerCitations(
  packet: EvidencePacket,
  output: AskMemoryOutput,
): AskMemoryOutput {
  const allowedExperiments = new Set(packet.experiments.map((item) => item.experimentId))
  const allowedPassages = new Set(packet.passages.map((item) => item.passageId))

  if (output.status === 'insufficient_evidence') {
    return output
  }

  for (const finding of output.findings) {
    for (const experimentId of finding.experimentIds) {
      if (!allowedExperiments.has(experimentId)) {
        throw new AnswerCitationError(`Experiment ${experimentId} is not in the evidence packet`)
      }
    }
    for (const passageId of finding.passageIds) {
      if (!allowedPassages.has(passageId)) {
        throw new AnswerCitationError(`Passage ${passageId} is not in the evidence packet`)
      }
    }
  }

  return output
}

export class AnswerCitationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AnswerCitationError'
  }
}

export async function synthesizeAnswer(
  deps: AnsweringDeps,
  packet: EvidencePacket,
): Promise<AskMemoryOutput> {
  if (packet.experiments.length === 0) {
    return {
      status: 'insufficient_evidence',
      summary: 'Not enough grounded evidence was found to answer this question.',
      findings: [],
      overallPattern: null,
      evidenceStrength: null,
      evidenceGaps: ['No experiments matched the question within this agency.'],
    }
  }

  const message = [
    deps.systemPrompt,
    '',
    `Question: ${packet.question}`,
    '',
    'Evidence packet:',
    JSON.stringify(packet, null, 2),
  ].join('\n')

  const response = await deps.prompt(message, {
    result: AskMemoryOutputSchema,
    model: deps.model ?? SYNTHESIS_MODEL,
  })

  return validateAnswerCitations(packet, response.data)
}

export async function persistRetrievalResult(
  tx: AgencyTx,
  agencyId: AgencyId,
  queryId: QueryId,
  rankedCandidates: CandidateScore[],
): Promise<void> {
  await saveQueryCandidates(tx, agencyId, queryId, rankedCandidates)
}

export async function persistAnswerResult(
  tx: AgencyTx,
  agencyId: AgencyId,
  queryId: QueryId,
  output: AskMemoryOutput,
): Promise<void> {
  await finalizeMemoryQuery(tx, agencyId, queryId, output)
  if (output.status === 'success') {
    await saveQueryCitations(tx, agencyId, queryId, output.findings)
  }
}

export type PersistedAnswer = {
  queryId: QueryId
  output: AskMemoryOutput
}

export function findingsFromOutput(output: AskMemoryOutput): AnswerFinding[] {
  return output.findings
}

export const RETRIEVAL_VERSION = RETRIEVAL_CONFIG_VERSION
