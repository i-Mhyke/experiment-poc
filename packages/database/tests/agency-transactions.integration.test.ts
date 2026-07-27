import * as v from 'valibot'
import { sql } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'

import { AgencyIdSchema } from '@experiment-memory/contracts'

import { createDatabase } from '../src/client'
import { createSource } from '../src/repositories/sources'
import { withAgencyTransaction } from '../src/tenancy/with-agency-transaction'
import {
  applyMigrations,
  hasTestDatabase,
  requireTestDatabaseUrl,
  resetDatabase,
} from './helpers/database'
import { seedAgencyMemoryFixture } from './helpers/fixtures'

describe.skipIf(!hasTestDatabase())('agency transactions', () => {
  let connectionString = ''
  let agencyA = ''
  let agencyB = ''

  beforeAll(async () => {
    connectionString = requireTestDatabaseUrl()
    await resetDatabase(connectionString)
    await applyMigrations(connectionString)
    const db = createDatabase(connectionString)
    const a = await seedAgencyMemoryFixture(connectionString, 'tx-agency-a', 11)
    const b = await seedAgencyMemoryFixture(connectionString, 'tx-agency-b', 12)
    agencyA = a.agencyId
    agencyB = b.agencyId
    void db
  })

  it('rejects invalid agency ids before opening a transaction', async () => {
    const db = createDatabase(connectionString)
    await expect(
      withAgencyTransaction(db, 'not-a-uuid' as never, async () => 'ok'),
    ).rejects.toThrow()
    expect(v.safeParse(AgencyIdSchema, 'not-a-uuid').success).toBe(false)
  })

  it('scopes reads to the selected agency', async () => {
    const db = createDatabase(connectionString)
    const scopedA = await withAgencyTransaction(db, agencyA as never, async (tx) => {
      const result = await tx.execute(sql`SELECT count(*)::int AS total FROM experiments`)
      return (result.rows[0] as { total: number }).total
    })
    const scopedB = await withAgencyTransaction(db, agencyB as never, async (tx) => {
      const result = await tx.execute(sql`SELECT count(*)::int AS total FROM experiments`)
      return (result.rows[0] as { total: number }).total
    })

    expect(scopedA).toBe(1)
    expect(scopedB).toBe(1)
  })

  it('rolls back writes when the callback throws', async () => {
    const db = createDatabase(connectionString)
    await expect(
      withAgencyTransaction(db, agencyA as never, async (tx) => {
        await createSource(tx, agencyA, {
          clientName: 'Rollback Client',
          source: { kind: 'html_upload', html: '<p>rollback</p>' },
        })
        throw new Error('rollback')
      }),
    ).rejects.toThrow('rollback')

    const count = await withAgencyTransaction(db, agencyA as never, async (tx) => {
      const result = await tx.execute(sql`SELECT count(*)::int AS total FROM sources`)
      return (result.rows[0] as { total: number }).total
    })
    expect(count).toBe(1)
  })

  it('does not leak agency settings across transactions', async () => {
    const db = createDatabase(connectionString)
    await withAgencyTransaction(db, agencyA as never, async () => undefined)
    const setting = await db.transaction(async (tx) => {
      const result = await tx.execute(sql`SELECT current_setting('app.agency_id', true) AS agency_id`)
      return (result.rows[0] as { agency_id: string }).agency_id
    })
    expect(setting).toBe('')
  })
})
