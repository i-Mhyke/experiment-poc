export type MemoryGraphEdge = {
  agencyId: string
  sourceNodeType: string
  sourceNodeId: string
  relation: string
  targetNodeType: string
  targetNodeId: string
  experimentId: string | null
  metadata: Record<string, unknown> | null
}

export type GraphSeedCandidate = {
  experimentId: string
  agencyId: string
}

export type GraphExpansion = {
  experimentId: string
  score: number
  reason: string
  path: string[]
}

function conceptLabel(edge: MemoryGraphEdge): string {
  const label = edge.metadata?.label
  return typeof label === 'string' ? label : edge.targetNodeId
}

function relationPrefix(edge: MemoryGraphEdge): string {
  if (edge.relation === 'measures' || edge.metadata?.conceptType === 'metric') {
    return 'Same metric'
  }

  if (edge.relation === 'reports' || edge.relation === 'generates') {
    return 'Related learning'
  }

  return 'Same concept'
}

function addExpansion(
  map: Map<string, GraphExpansion>,
  experimentId: string,
  score: number,
  reason: string,
  path: string[],
): void {
  const existing = map.get(experimentId)
  if (!existing || score > existing.score) {
    map.set(experimentId, { experimentId, score, reason, path })
  }
}

export function expandGraph(
  seedCandidates: GraphSeedCandidate[],
  seedConceptIds: string[],
  edges: MemoryGraphEdge[],
  agencyId: string,
  requestedConceptIds: Set<string> = new Set(seedConceptIds),
  maxHops = 2,
): GraphExpansion[] {
  const seedExperiments = new Set(
    seedCandidates
      .filter((candidate) => candidate.agencyId === agencyId)
      .map((candidate) => candidate.experimentId),
  )
  const expansions = new Map<string, GraphExpansion>()
  const agencyEdges = edges.filter((edge) => edge.agencyId === agencyId)

  for (const edge of agencyEdges) {
    if (edge.agencyId !== agencyId) {
      continue
    }

    if (
      edge.sourceNodeType === 'experiment' &&
      edge.targetNodeType === 'concept' &&
      requestedConceptIds.has(edge.targetNodeId) &&
      edge.experimentId &&
      !seedExperiments.has(edge.experimentId)
    ) {
      const label = conceptLabel(edge)
      addExpansion(expansions, edge.experimentId, 1.0, `${relationPrefix(edge)}: ${label}`, [
        `concept:${edge.targetNodeId}`,
        `experiment:${edge.experimentId}`,
      ])
    }
  }

  if (maxHops < 2) {
    return [...expansions.values()].sort(
      (left, right) => right.score - left.score || left.experimentId.localeCompare(right.experimentId),
    )
  }

  const conceptsByExperiment = new Map<string, string[]>()
  for (const edge of agencyEdges) {
    if (
      edge.sourceNodeType === 'experiment' &&
      edge.targetNodeType === 'concept' &&
      edge.experimentId
    ) {
      const concepts = conceptsByExperiment.get(edge.experimentId) ?? []
      concepts.push(edge.targetNodeId)
      conceptsByExperiment.set(edge.experimentId, concepts)
    }
  }

  for (const seedId of seedExperiments) {
    const seedConcepts = conceptsByExperiment.get(seedId) ?? []

    for (const conceptId of seedConcepts) {
      for (const edge of agencyEdges) {
        if (
          edge.sourceNodeType !== 'experiment' ||
          edge.targetNodeType !== 'concept' ||
          edge.targetNodeId !== conceptId ||
          !edge.experimentId ||
          edge.experimentId === seedId ||
          seedExperiments.has(edge.experimentId)
        ) {
          continue
        }

        const label = conceptLabel(edge)
        addExpansion(expansions, edge.experimentId, 0.5, `Shared ${label}`, [
          `experiment:${seedId}`,
          `concept:${conceptId}`,
          `experiment:${edge.experimentId}`,
        ])
      }
    }
  }

  return [...expansions.values()].sort(
    (left, right) => right.score - left.score || left.experimentId.localeCompare(right.experimentId),
  )
}
