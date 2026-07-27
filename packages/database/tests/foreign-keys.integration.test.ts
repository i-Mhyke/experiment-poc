import { sql } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'

import { createDatabase } from '../src/client'
import { withAgencyTransaction } from '../src/tenancy/with-agency-transaction'
import {
  applyMigrations,
  hasTestDatabase,
  requireTestDatabaseUrl,
  resetDatabase,
} from './helpers/database'
import { seedAgencyMemoryFixture } from './helpers/fixtures'

describe.skipIf(!hasTestDatabase())('composite foreign keys', () => {
  let connectionString = ''
  let agencyA = ''
  let agencyB = ''
  let agencyBSource = ''

  beforeAll(async () => {
    connectionString = requireTestDatabaseUrl()
    await resetDatabase(connectionString)
    await applyMigrations(connectionString)
    const a = await seedAgencyMemoryFixture(connectionString, 'fk-agency-a', 51)
    const b = await seedAgencyMemoryFixture(connectionString, 'fk-agency-b', 52)
    agencyA = a.agencyId
    agencyB = b.agencyId
    agencyBSource = b.sourceId
  })

  it('rejects cross-agency experiment to source relationships', async () => {
    const db = createDatabase(connectionString)
    await expect(
      withAgencyTransaction(db, agencyA as never, async (tx) =>
        tx.execute(sql`
          INSERT INTO experiments (
            agency_id, source_id, client_id, record_type, evidence_type,
            completeness_flags, completeness_score, confidence_label, confidence_reasons,
            created_at, updated_at
          )
          SELECT
            ${agencyA}::uuid,
            ${agencyBSource}::uuid,
            client_id,
            'experiment',
            'reported',
            '{"hypothesis":false,"intervention":false,"baselineMetric":false,"resultMetric":false,"duration":false,"sampleSize":false,"learning":false}'::jsonb,
            0,
            'low',
            '[]'::jsonb,
            now(),
            now()
          FROM experiments
          WHERE agency_id = ${agencyA}::uuid
          LIMIT 1
        `),
      ),
    ).rejects.toThrow()
  })
})
