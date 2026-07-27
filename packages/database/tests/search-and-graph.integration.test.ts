import { beforeAll, describe, expect, it } from 'vitest'

import { createDatabase } from '../src/client'
import { listRepeatedPatternEdges } from '../src/repositories/patterns'
import {
  explainFullTextPlan,
  explainSemanticPlan,
  explainStructuredPlan,
  expandGraphOneHop,
  searchExperimentsByConcepts,
  searchExperimentsFullText,
  searchExperimentsSemantic,
} from '../src/repositories/retrieval'
import { withAgencyTransaction } from '../src/tenancy/with-agency-transaction'
import {
  applyMigrations,
  fixtureVector,
  hasTestDatabase,
  nearbyVector,
  requireTestDatabaseUrl,
  resetDatabase,
  SHARED_FIXTURE,
} from './helpers/database'
import { seedAgencyMemoryFixture } from './helpers/fixtures'

describe.skipIf(!hasTestDatabase())('search and graph primitives', () => {
  let connectionString = ''
  let agencyA = ''
  let agencyB = ''
  let agencyAExperiment = ''
  let agencyAVector: number[] = []

  beforeAll(async () => {
    connectionString = requireTestDatabaseUrl()
    await resetDatabase(connectionString)
    await applyMigrations(connectionString)
    const a = await seedAgencyMemoryFixture(connectionString, 'search-agency-a', 31)
    const b = await seedAgencyMemoryFixture(connectionString, 'search-agency-b', 32)
    agencyA = a.agencyId
    agencyB = b.agencyId
    agencyAExperiment = a.experimentId
    agencyAVector = a.vector
  })

  it('returns semantic matches only for the scoped agency', async () => {
    const db = createDatabase(connectionString)
    const queryVector = nearbyVector(agencyAVector, 0.0001)

    const scopedA = await withAgencyTransaction(db, agencyA as never, async (tx) =>
      searchExperimentsSemantic(tx, agencyA, queryVector, 5),
    )
    const scopedB = await withAgencyTransaction(db, agencyB as never, async (tx) =>
      searchExperimentsSemantic(tx, agencyB, queryVector, 5),
    )

    expect(scopedA.some((row) => row.experimentId === agencyAExperiment)).toBe(true)
    expect(scopedB.some((row) => row.experimentId === agencyAExperiment)).toBe(false)
  })

  it('returns full-text matches only for the scoped agency', async () => {
    const db = createDatabase(connectionString)
    const query = SHARED_FIXTURE.problem

    const scopedA = await withAgencyTransaction(db, agencyA as never, async (tx) =>
      searchExperimentsFullText(tx, agencyA, query, 5),
    )
    const scopedB = await withAgencyTransaction(db, agencyB as never, async (tx) =>
      searchExperimentsFullText(tx, agencyB, query, 5),
    )

    expect(scopedA.length).toBeGreaterThan(0)
    expect(scopedB.every((row) => row.experimentId !== agencyAExperiment)).toBe(true)
  })

  it('returns structured concept matches only for the scoped agency', async () => {
    const db = createDatabase(connectionString)
    const scopedA = await withAgencyTransaction(db, agencyA as never, async (tx) =>
      searchExperimentsByConcepts(tx, agencyA, [SHARED_FIXTURE.metric], ['metric'], 5),
    )
    const scopedB = await withAgencyTransaction(db, agencyB as never, async (tx) =>
      searchExperimentsByConcepts(tx, agencyB, [SHARED_FIXTURE.metric], ['metric'], 5),
    )

    expect(scopedA.length).toBeGreaterThan(0)
    expect(scopedB.every((row) => row.experimentId !== agencyAExperiment)).toBe(true)
  })

  it('expands graph candidates within the same agency', async () => {
    const db = createDatabase(connectionString)
    const expanded = await withAgencyTransaction(db, agencyA as never, async (tx) =>
      expandGraphOneHop(tx, agencyA, [agencyAExperiment as never], 5),
    )

    expect(expanded.every((row) => row.experimentId !== agencyAExperiment)).toBe(true)
  })

  it('groups repeated pattern edges by agency', async () => {
    const db = createDatabase(connectionString)
    const patternsA = await withAgencyTransaction(db, agencyA as never, async (tx) =>
      listRepeatedPatternEdges(tx, agencyA, 1, 10),
    )
    const patternsB = await withAgencyTransaction(db, agencyB as never, async (tx) =>
      listRepeatedPatternEdges(tx, agencyB, 1, 10),
    )

    const idsA = new Set(patternsA.flatMap((row) => row.experimentIds))
    const idsB = new Set(patternsB.flatMap((row) => row.experimentIds))
    for (const id of idsA) {
      expect(idsB.has(id)).toBe(false)
    }
  })

  it('uses intended indexes for semantic, text, and structured plans', async () => {
    const db = createDatabase(connectionString)
    const queryVector = fixtureVector(31)

    const semanticPlan = await withAgencyTransaction(db, agencyA as never, async (tx) =>
      explainSemanticPlan(tx, agencyA, queryVector),
    )
    const textPlan = await withAgencyTransaction(db, agencyA as never, async (tx) =>
      explainFullTextPlan(tx, agencyA, SHARED_FIXTURE.problem),
    )
    const structuredPlan = await withAgencyTransaction(db, agencyA as never, async (tx) =>
      explainStructuredPlan(tx, agencyA, SHARED_FIXTURE.metric),
    )

    const semanticJson = JSON.stringify(semanticPlan)
    const textJson = JSON.stringify(textPlan)
    const structuredJson = JSON.stringify(structuredPlan)

    expect(semanticJson).toMatch(/experiments_embedding_hnsw_idx|vector/)
    expect(textJson).toMatch(/experiments_search_vector_gin_idx|Bitmap Index Scan/)
    expect(structuredJson).toMatch(/experiment_concepts|concepts/)
  })
})
