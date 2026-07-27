import { beforeAll, describe, expect, it } from 'vitest'

import { createDatabase, withAgencyTransaction } from '@experiment-memory/database'
import {
  applyMigrations,
  hasTestDatabase,
  nearbyVector,
  requireTestDatabaseUrl,
  resetDatabase,
  SHARED_FIXTURE,
} from '../../../packages/database/tests/helpers/database'
import { seedAgencyMemoryFixture } from '../../../packages/database/tests/helpers/fixtures'
import { analyzeQuery } from '@experiment-memory/memory'

import { retrieveCandidates } from '../src/services/retrieval'

describe.skipIf(!hasTestDatabase())('retrieval service', () => {
  let connectionString = ''
  let agencyA = ''
  let agencyB = ''
  let agencyAExperiment = ''
  let agencyAVector: number[] = []

  beforeAll(async () => {
    connectionString = requireTestDatabaseUrl()
    await resetDatabase(connectionString)
    await applyMigrations(connectionString)
    const a = await seedAgencyMemoryFixture(connectionString, 'agent-retrieval-a', 81)
    const b = await seedAgencyMemoryFixture(connectionString, 'agent-retrieval-b', 82)
    agencyA = a.agencyId
    agencyB = b.agencyId
    agencyAExperiment = a.experimentId
    agencyAVector = a.vector
  })

  it('returns ranked candidates scoped to the agency', async () => {
    const db = createDatabase(connectionString)
    const analysis = analyzeQuery(SHARED_FIXTURE.problem)
    const queryVector = nearbyVector(agencyAVector, 0.0001)

    const rankedA = await withAgencyTransaction(db, agencyA as never, async (tx) =>
      retrieveCandidates(tx, agencyA as never, analysis, queryVector),
    )
    const rankedB = await withAgencyTransaction(db, agencyB as never, async (tx) =>
      retrieveCandidates(tx, agencyB as never, analysis, queryVector),
    )

    expect(rankedA.some((candidate) => candidate.experimentId === agencyAExperiment)).toBe(true)
    expect(rankedB.some((candidate) => candidate.experimentId === agencyAExperiment)).toBe(false)
    expect(rankedA.length).toBeLessThanOrEqual(12)
    expect(rankedA[0]?.rank).toBe(1)
  })

  it('includes taxonomy matches for metric aliases', async () => {
    const db = createDatabase(connectionString)
    const analysis = analyzeQuery(`What changed ${SHARED_FIXTURE.metric}?`)

    const ranked = await withAgencyTransaction(db, agencyA as never, async (tx) =>
      retrieveCandidates(tx, agencyA as never, analysis, null),
    )

    expect(ranked.some((candidate) => candidate.taxonomyGraphScore > 0)).toBe(true)
  })
})
