import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'

import * as schema from './schema'

export function createDatabase(connectionString: string) {
  const sql = neon(connectionString)
  return drizzle(sql, { schema })
}

export type Database = ReturnType<typeof createDatabase>

export type AgencyTx = Parameters<Parameters<Database['transaction']>[0]>[0]
