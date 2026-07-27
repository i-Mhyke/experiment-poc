export type GraphEdge = {
  fromId: string
  toId: string
  relation: string
  agencyId: string
  reason: string
  score: number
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

export function expandGraph(
  seedCandidates: GraphSeedCandidate[],
  edges: GraphEdge[],
  agencyId: string,
  maxHops = 2,
): GraphExpansion[] {
  const seeds = new Set(seedCandidates.map((candidate) => candidate.experimentId))
  const expansions = new Map<string, GraphExpansion>()

  for (const edge of edges) {
    if (edge.agencyId !== agencyId) {
      continue
    }

    const connectsSeed = seeds.has(edge.fromId) || seeds.has(edge.toId)
    if (!connectsSeed) {
      continue
    }

    const experimentId = seeds.has(edge.fromId) ? edge.toId : edge.fromId
    if (seeds.has(experimentId)) {
      continue
    }

    const hopScore = edge.score
    if (hopScore <= 0 || hopScore > maxHops) {
      continue
    }

    const existing = expansions.get(experimentId)
    if (!existing || hopScore > existing.score) {
      expansions.set(experimentId, {
        experimentId,
        score: hopScore,
        reason: edge.reason,
        path: [edge.fromId, edge.toId],
      })
    }
  }

  return [...expansions.values()].sort((left, right) => right.score - left.score)
}
