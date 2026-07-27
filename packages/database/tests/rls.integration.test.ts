import { sql } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'

import { createDatabase } from '../src/client'
import { withAgencyTransaction } from '../src/tenancy/with-agency-transaction'
import {
  applyMigrations,
  hasTestDatabase,
  requireTestDatabaseUrl,
  resetDatabase,
  withRuntimeRole,
} from './helpers/database'
import { seedAgencyMemoryFixture } from './helpers/fixtures'

describe.skipIf(!hasTestDatabase())('row level security', () => {
  let ownerUrl = ''
  let runtimeUrl = ''
  let agencyA = ''
  let agencyB = ''

  beforeAll(async () => {
    ownerUrl = requireTestDatabaseUrl()
    await resetDatabase(ownerUrl)
    await applyMigrations(ownerUrl)
    runtimeUrl = await withRuntimeRole(ownerUrl, async (url) => url)
    const a = await seedAgencyMemoryFixture(ownerUrl, 'rls-agency-a', 41)
    const b = await seedAgencyMemoryFixture(ownerUrl, 'rls-agency-b', 42)
    agencyA = a.agencyId
    agencyB = b.agencyId
  })

  it('denies unscoped runtime reads', async () => {
    const db = createDatabase(runtimeUrl)
    const result = await db.execute(sql`SELECT count(*)::int AS total FROM experiments`)
    expect((result.rows[0] as { total: number }).total).toBe(0)
  })

  it('returns rows only for the scoped agency', async () => {
    const db = createDatabase(runtimeUrl)
    const countA = await withAgencyTransaction(db, agencyA as never, async (tx) => {
      const result = await tx.execute(sql`SELECT count(*)::int AS total FROM experiments`)
      return (result.rows[0] as { total: number }).total
    })
    const countB = await withAgencyTransaction(db, agencyB as never, async (tx) => {
      const result = await tx.execute(sql`SELECT count(*)::int AS total FROM experiments`)
      return (result.rows[0] as { total: number }).total
    })

    expect(countA).toBe(1)
    expect(countB).toBe(1)
  })

  it('blocks cross-agency inserts at the policy boundary', async () => {
    const db = createDatabase(runtimeUrl)
    await expect(
      withAgencyTransaction(db, agencyA as never, async (tx) =>
        tx.execute(sql`
          INSERT INTO clients (agency_id, canonical_name, display_name, created_at, updated_at)
          VALUES (${agencyB}::uuid, 'cross', 'Cross', now(), now())
        `),
      ),
    ).rejects.toThrow()
  })
})
