import { sql } from 'drizzle-orm'
import * as v from 'valibot'

import type { AgencyId } from '@experiment-memory/contracts'
import { AgencyIdSchema } from '@experiment-memory/contracts'

import type { AgencyTx, Database } from '../client'

export type { AgencyTx }

export async function withAgencyTransaction<T>(
  db: Database,
  agencyId: AgencyId,
  fn: (tx: AgencyTx) => Promise<T>,
): Promise<T> {
  v.parse(AgencyIdSchema, agencyId)

  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.agency_id', ${agencyId}, true)`)
    return fn(tx)
  })
}
