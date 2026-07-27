import { beforeAll, describe, expect, it } from 'vitest'

import { createDatabase } from '../src/client'
import { listRepeatedPatternEdges } from '../src/repositories/patterns'
import {
  expandGraphOneHop,
  expandGraphTwoHop,
  getGraphEdgesForExperiments,
  getRelatedExperiments,
} from '../src/repositories/retrieval'
import { withAgencyTransaction } from '../src/tenancy/with-agency-transaction'
import {
  applyMigrations,
  hasTestDatabase,
  requireTestDatabaseUrl,
  resetDatabase,
} from './helpers/database'
import { seedAgencyMemoryFixture } from './helpers/fixtures'

describe.skipIf(!hasTestDatabase())('graph isolation', () => {
  let connectionString = ''
  let agencyA = ''
  let agencyB = ''
  let agencyAExperiment = ''

  beforeAll(async () => {
    connectionString = requireTestDatabaseUrl()
    await resetDatabase(connectionString)
    await applyMigrations(connectionString)
    const a = await seedAgencyMemoryFixture(connectionString, 'graph-agency-a', 71)
    const b = await seedAgencyMemoryFixture(connectionString, 'graph-agency-b', 72)
    agencyA = a.agencyId
    agencyB = b.agencyId
    agencyAExperiment = a.experimentId
  })

  it('returns graph edges only for the scoped agency', async () => {
    const db = createDatabase(connectionString)
    const edgesA = await withAgencyTransaction(db, agencyA as never, async (tx) =>
      getGraphEdgesForExperiments(tx, agencyA, [agencyAExperiment as never]),
    )
    const edgesB = await withAgencyTransaction(db, agencyB as never, async (tx) =>
      getGraphEdgesForExperiments(tx, agencyB, [agencyAExperiment as never]),
    )

    expect(edgesA.length).toBeGreaterThan(0)
    expect(edgesB).toHaveLength(0)
  })

  it('keeps graph expansion and related experiments within agency boundaries', async () => {
    const db = createDatabase(connectionString)
    const oneHop = await withAgencyTransaction(db, agencyB as never, async (tx) =>
      expandGraphOneHop(tx, agencyB, [agencyAExperiment as never], 5),
    )
    const twoHop = await withAgencyTransaction(db, agencyB as never, async (tx) =>
      expandGraphTwoHop(tx, agencyB, [], 5),
    )
    const related = await withAgencyTransaction(db, agencyB as never, async (tx) =>
      getRelatedExperiments(tx, agencyB, agencyAExperiment as never, 5),
    )
    const patterns = await withAgencyTransaction(db, agencyB as never, async (tx) =>
      listRepeatedPatternEdges(tx, agencyB, 1, 10),
    )

    expect(oneHop.some((row) => row.experimentId === agencyAExperiment)).toBe(false)
    expect(twoHop.some((row) => row.experimentId === agencyAExperiment)).toBe(false)
    expect(related.some((row) => row.experimentId === agencyAExperiment)).toBe(false)
    expect(patterns.flatMap((row) => row.experimentIds).includes(agencyAExperiment as never)).toBe(false)
  })
})
