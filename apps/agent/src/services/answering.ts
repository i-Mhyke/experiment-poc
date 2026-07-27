import type {
  AgencyId,
  AskMemoryOutput,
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
  expandGraphOneHop,
  getExperimentDetail,
  searchExperimentsByConcepts,
  searchExperimentsFullText,
  searchExperimentsSemantic,
  searchPassagesFullText,
  searchPassagesSemantic,
} from '@experiment-memory/database'
import { buildFullTextQuery, matchConcepts, rankCandidates } from '@experiment-memory/memory'

import type { EmbeddingClient } from './embedding-client'
import type { StructuredPrompt } from './extraction'
import { RETRIEVAL_CONFIG_VERSION, SYNTHESIS_MODEL } from './model-config'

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

export async function buildEvidencePacket(
  tx: AgencyTx,
  agencyId: AgencyId,
  question: string,
  embeddingClient: EmbeddingClient,
): Promise<EvidencePacket> {
  const concepts = matchConcepts(question)
  const fullTextQuery = buildFullTextQuery(question)
  const [queryVector] = await embeddingClient.embed([question])

  const semantic = queryVector
    ? await searchExperimentsSemantic(tx, agencyId, queryVector, 30)
    : []
  const fullText = await searchExperimentsFullText(tx, agencyId, fullTextQuery, 30)
  const taxonomy = await searchExperimentsByConcepts(
    tx,
    agencyId,
    concepts.map((concept) => concept.canonical),
    undefined,
    30,
  )

  const ranked = rankCandidates([
    semantic.map((candidate) => ({
      experimentId: candidate.experimentId,
      semanticScore: candidate.score,
      retrievalReason: candidate.reason,
    })),
    fullText.map((candidate) => ({
      experimentId: candidate.experimentId,
      fullTextScore: candidate.score,
      retrievalReason: candidate.reason,
    })),
    taxonomy.map((candidate) => ({
      experimentId: candidate.experimentId,
      taxonomyGraphScore: candidate.score,
      retrievalReason: candidate.reason,
    })),
  ])

  const seedIds = ranked.slice(0, 12).map((candidate) => candidate.experimentId)
  const graph = await expandGraphOneHop(tx, agencyId, seedIds, 12)
  const merged = rankCandidates([
    ranked.map((candidate) => ({
      experimentId: candidate.experimentId,
      semanticScore: candidate.semanticScore,
      fullTextScore: candidate.fullTextScore,
      taxonomyGraphScore: candidate.taxonomyGraphScore,
      retrievalReason: candidate.retrievalReason,
    })),
    graph.map((candidate) => ({
      experimentId: candidate.experimentId,
      taxonomyGraphScore: candidate.score,
      retrievalReason: candidate.reason,
    })),
  ])

  const selectedExperimentIds = merged.slice(0, 8).map((candidate) => candidate.experimentId)
  const passageSemantic = queryVector
    ? await searchPassagesSemantic(tx, agencyId, queryVector, 12)
    : []
  const passageFullText = await searchPassagesFullText(tx, agencyId, fullTextQuery, 12)

  const passageScores = new Map<string, number>()
  for (const row of [...passageSemantic, ...passageFullText]) {
    passageScores.set(row.passageId, Math.max(passageScores.get(row.passageId) ?? 0, row.score))
  }

  const selectedPassageIds = [...passageScores.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, 12)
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
    question,
    experiments,
    passages,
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

export type PersistedAnswer = {
  queryId: QueryId
  output: AskMemoryOutput
}

export function findingsFromOutput(output: AskMemoryOutput): AnswerFinding[] {
  return output.findings
}

export const RETRIEVAL_VERSION = RETRIEVAL_CONFIG_VERSION
