import { beforeAll, describe, expect, it } from 'vitest'

import { createDatabase } from '../src/client'
import {
  searchExperimentsByConcepts,
  searchExperimentsFullText,
  searchExperimentsSemantic,
  searchPassagesFullText,
  searchPassagesSemantic,
} from '../src/repositories/retrieval'
import { withAgencyTransaction } from '../src/tenancy/with-agency-transaction'
import {
  applyMigrations,
  hasTestDatabase,
  nearbyVector,
  requireTestDatabaseUrl,
  resetDatabase,
  SHARED_FIXTURE,
} from './helpers/database'
import { seedAgencyMemoryFixture } from './helpers/fixtures'

describe.skipIf(!hasTestDatabase())('retrieval isolation', () => {
  let connectionString = ''
  let agencyA = ''
  let agencyB = ''
  let agencyAExperiment = ''
  let agencyAVector: number[] = []

  beforeAll(async () => {
    connectionString = requireTestDatabaseUrl()
    await resetDatabase(connectionString)
    await applyMigrations(connectionString)
    const a = await seedAgencyMemoryFixture(connectionString, 'retrieval-agency-a', 61)
    const b = await seedAgencyMemoryFixture(connectionString, 'retrieval-agency-b', 62)
    agencyA = a.agencyId
    agencyB = b.agencyId
    agencyAExperiment = a.experimentId
    agencyAVector = a.vector
  })

  it('never returns the other agency from any retrieval lane', async () => {
    const db = createDatabase(connectionString)
    const queryVector = nearbyVector(agencyAVector, 0.0001)

    const lanes = await Promise.all([
      withAgencyTransaction(db, agencyB as never, async (tx) =>
        searchExperimentsSemantic(tx, agencyB, queryVector, 10),
      ),
      withAgencyTransaction(db, agencyB as never, async (tx) =>
        searchExperimentsFullText(tx, agencyB, SHARED_FIXTURE.problem, 10),
      ),
      withAgencyTransaction(db, agencyB as never, async (tx) =>
        searchExperimentsByConcepts(tx, agencyB, [SHARED_FIXTURE.metric], ['metric'], 10),
      ),
      withAgencyTransaction(db, agencyB as never, async (tx) =>
        searchPassagesSemantic(tx, agencyB, queryVector, 10),
      ),
      withAgencyTransaction(db, agencyB as never, async (tx) =>
        searchPassagesFullText(tx, agencyB, SHARED_FIXTURE.passageText, 10),
      ),
    ])

    for (const lane of lanes) {
      for (const row of lane) {
        if ('experimentId' in row && row.experimentId) {
          expect(row.experimentId).not.toBe(agencyAExperiment)
        }
      }
    }
  })
})
