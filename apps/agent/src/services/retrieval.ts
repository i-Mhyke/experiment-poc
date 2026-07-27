import type { AgencyId, CandidateScore, ExperimentId } from '@experiment-memory/contracts'
import type { AgencyTx, GraphEdge } from '@experiment-memory/database'
import {
  findConceptIdsByCanonicalNames,
  getExperimentsByIds,
  getGraphEdgesForExperiments,
  searchExperimentsByConcepts,
  searchExperimentsFullText,
  searchExperimentsSemantic,
} from '@experiment-memory/database'
import {
  expandGraph,
  rankCandidates,
  type MemoryGraphEdge,
  type QueryAnalysis,
  type RetrievalLaneCandidate,
} from '@experiment-memory/memory'

const LANE_LIMIT = 30
const RESULT_LIMIT = 12
const GRAPH_SEED_COUNT = 6

function toMemoryGraphEdge(edge: GraphEdge): MemoryGraphEdge {
  return {
    agencyId: edge.agencyId,
    sourceNodeType: edge.sourceNodeType,
    sourceNodeId: edge.sourceNodeId,
    relation: edge.relation,
    targetNodeType: edge.targetNodeType,
    targetNodeId: edge.targetNodeId,
    experimentId: edge.experimentId,
    metadata: edge.metadata,
  }
}

function laneCandidate(
  experimentId: ExperimentId,
  scores: Partial<RetrievalLaneCandidate>,
  reason: string,
): RetrievalLaneCandidate {
  return {
    experimentId,
    ...scores,
    retrievalReason: reason,
  }
}

export async function retrieveCandidates(
  tx: AgencyTx,
  agencyId: AgencyId,
  analysis: QueryAnalysis,
  queryVector: number[] | null,
): Promise<CandidateScore[]> {
  const conceptNames = analysis.concepts.map((concept) => concept.canonical)

  const [semantic, fullText, taxonomy] = await Promise.all([
    queryVector
      ? searchExperimentsSemantic(tx, agencyId, queryVector, LANE_LIMIT)
      : Promise.resolve([]),
    searchExperimentsFullText(tx, agencyId, analysis.fullTextQuery, LANE_LIMIT),
    searchExperimentsByConcepts(tx, agencyId, conceptNames, undefined, LANE_LIMIT),
  ])

  const experimentIds = [
    ...new Set(
      [...semantic, ...fullText, ...taxonomy].map((candidate) => candidate.experimentId),
    ),
  ]
  const experimentRows = await getExperimentsByIds(tx, experimentIds)
  const metadataById = new Map(
    experimentRows.map((row) => [
      row.id,
      {
        confidenceLabel: row.confidenceLabel,
        completenessScore: row.completenessScore,
      },
    ]),
  )

  const enrich = (candidate: RetrievalLaneCandidate): RetrievalLaneCandidate => {
    const metadata = metadataById.get(candidate.experimentId)
    return {
      ...candidate,
      confidenceLabel: metadata?.confidenceLabel ?? 'low',
      completenessScore: metadata?.completenessScore ?? 0,
    }
  }

  const preGraph = rankCandidates([
    semantic.map((candidate) =>
      enrich(
        laneCandidate(candidate.experimentId, { semanticScore: candidate.score }, candidate.reason),
      ),
    ),
    fullText.map((candidate) =>
      enrich(
        laneCandidate(candidate.experimentId, { fullTextScore: candidate.score }, candidate.reason),
      ),
    ),
    taxonomy.map((candidate) =>
      enrich(
        laneCandidate(
          candidate.experimentId,
          { taxonomyGraphScore: candidate.score },
          candidate.reason,
        ),
      ),
    ),
  ])

  const seedExperiments = preGraph.slice(0, GRAPH_SEED_COUNT).map((candidate) => candidate.experimentId)
  const seedConceptIds = await findConceptIdsByCanonicalNames(tx, agencyId, conceptNames)
  const edges = await getGraphEdgesForExperiments(tx, agencyId, seedExperiments)
  const graphExpansions = expandGraph(
    seedExperiments.map((experimentId) => ({ experimentId, agencyId })),
    seedConceptIds,
    edges.map(toMemoryGraphEdge),
    agencyId,
    new Set(seedConceptIds),
  )

  const graphLanes = graphExpansions.map((expansion) =>
    enrich(
      laneCandidate(expansion.experimentId as ExperimentId, {
        taxonomyGraphScore: expansion.score,
      }, expansion.reason),
    ),
  )

  const merged = rankCandidates(
    [
      preGraph.map((candidate) =>
        enrich(
          laneCandidate(
            candidate.experimentId,
            {
              semanticScore: candidate.semanticScore,
              fullTextScore: candidate.fullTextScore,
              taxonomyGraphScore: candidate.taxonomyGraphScore,
            },
            candidate.retrievalReason,
          ),
        ),
      ),
      graphLanes,
    ],
    RESULT_LIMIT,
  )

  return merged
}
