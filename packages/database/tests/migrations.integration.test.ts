import { sql } from 'drizzle-orm'
import { describe, expect, it, beforeAll } from 'vitest'

import { createDatabase } from '../src/client'
import {
  applyMigrations,
  hasTestDatabase,
  requireTestDatabaseUrl,
  resetDatabase,
  withRuntimeRole,
} from './helpers/database'

describe.skipIf(!hasTestDatabase())('migrations and RLS', () => {
  let ownerUrl = ''
  let runtimeUrl = ''

  beforeAll(async () => {
    ownerUrl = requireTestDatabaseUrl()
    await resetDatabase(ownerUrl)
    await applyMigrations(ownerUrl)
    runtimeUrl = await withRuntimeRole(ownerUrl, async (url) => url)
  })

  it('returns zero tenant rows for unscoped runtime selects', async () => {
    const db = createDatabase(runtimeUrl)
    const result = await db.execute(sql`SELECT count(*)::int AS total FROM sources`)
    expect((result.rows[0] as { total: number }).total).toBe(0)
  })

  it('rejects inserts with a mismatched agency_id under RLS', async () => {
    const ownerDb = createDatabase(ownerUrl)
    const agency = await ownerDb.execute(sql`
      INSERT INTO agencies (name, slug, created_at, updated_at)
      VALUES ('RLS Agency', 'rls-agency', now(), now())
      RETURNING id
    `)
    const agencyA = (agency.rows[0] as { id: string }).id
    const agencyB = await ownerDb.execute(sql`
      INSERT INTO agencies (name, slug, created_at, updated_at)
      VALUES ('RLS Agency B', 'rls-agency-b', now(), now())
      RETURNING id
    `)
    const agencyBId = (agencyB.rows[0] as { id: string }).id

    const runtimeDb = createDatabase(runtimeUrl)
    await runtimeDb.transaction(async (tx) => {
      await tx.execute(sql`select set_config('app.agency_id', ${agencyA}, true)`)
      await expect(
        tx.execute(sql`
          INSERT INTO clients (agency_id, canonical_name, display_name, created_at, updated_at)
          VALUES (${agencyBId}::uuid, 'other', 'Other', now(), now())
        `),
      ).rejects.toThrow()
    })
  })
})
