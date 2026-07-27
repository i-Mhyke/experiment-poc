export * from './agencies'
export * from './sources'
export * from './experiments'
export * from './queries'
export * from './graph'

import {
  clients,
  ingestionRuns,
  sourcePassages,
  sources,
} from './sources'
import {
  concepts,
  experimentConcepts,
  experimentEvidence,
  experimentLearnings,
  experimentMetrics,
  experiments,
  learnings,
} from './experiments'
import { memoryQueries, queryCandidates, queryCitations } from './queries'

export const tenantTables = [
  clients,
  sources,
  sourcePassages,
  ingestionRuns,
  experiments,
  concepts,
  experimentConcepts,
  experimentMetrics,
  learnings,
  experimentLearnings,
  experimentEvidence,
  memoryQueries,
  queryCandidates,
  queryCitations,
] as const

export const schema = {
  clients,
  sources,
  sourcePassages,
  ingestionRuns,
  experiments,
  concepts,
  experimentConcepts,
  experimentMetrics,
  learnings,
  experimentLearnings,
  experimentEvidence,
  memoryQueries,
  queryCandidates,
  queryCitations,
}
