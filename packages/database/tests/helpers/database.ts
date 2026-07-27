import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { sql } from 'drizzle-orm'

import { createDatabase } from '../../src/client'

const packageRoot = fileURLToPath(new URL('..', import.meta.url))
const migrationsDir = join(packageRoot, 'migrations')

const BLOCKED_DATABASE_NAMES = ['prod', 'production', 'main', 'primary', 'neondb']

let migrationsApplied = false

export function getTestDatabaseUrl(): string | undefined {
  return process.env.TEST_DATABASE_URL
}

export function requireTestDatabaseUrl(): string {
  const url = getTestDatabaseUrl()
  if (!url) {
    throw new Error('TEST_DATABASE_URL is not set')
  }

  assertSafeTestDatabase(url)
  return url
}

export function assertSafeTestDatabase(url: string): void {
  const parsed = new URL(url.replace(/^postgresql:/, 'http:'))
  const databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, '')).toLowerCase()

  if (!databaseName) {
    throw new Error('TEST_DATABASE_URL must include a database name')
  }

  if (BLOCKED_DATABASE_NAMES.some((blocked) => databaseName === blocked || databaseName.includes(blocked))) {
    throw new Error(`Refusing to run integration tests against database "${databaseName}"`)
  }
}

export function hasTestDatabase(): boolean {
  try {
    if (!getTestDatabaseUrl()) {
      return false
    }
    assertSafeTestDatabase(getTestDatabaseUrl()!)
    return true
  } catch {
    return false
  }
}

function splitSqlStatements(sql: string): string[] {
  return sql
    .split(/--> statement-breakpoint/g)
    .map((statement) => statement.trim())
    .filter((statement) => statement.length > 0 && !statement.startsWith('--'))
}

export async function applyMigrations(connectionString?: string): Promise<void> {
  if (migrationsApplied) {
    return
  }

  const url = connectionString ?? requireTestDatabaseUrl()
  const db = createDatabase(url)
  const migrationFiles = readdirSync(migrationsDir)
    .filter((file: string) => file.endsWith('.sql'))
    .sort()

  for (const file of migrationFiles) {
    const contents = readFileSync(join(migrationsDir, file), 'utf8')
    for (const statement of splitSqlStatements(contents)) {
      await db.execute(sql.raw(statement))
    }
  }

  migrationsApplied = true
}

export function fixtureVector(seed: number): number[] {
  const vector = new Array<number>(1536)
  for (let index = 0; index < vector.length; index += 1) {
    const value = Math.sin((seed + index) * 0.01)
    vector[index] = Number(value.toFixed(6))
  }
  return vector
}

export function nearbyVector(base: number[], offset = 0.001): number[] {
  return base.map((value, index) => Number((value + ((index % 2 === 0 ? 1 : -1) * offset)).toFixed(6)))
}

export const SHARED_FIXTURE = {
  clientName: 'Acme Retail',
  problem: 'low checkout conversion',
  metric: 'conversion rate',
  passageText: 'We improved checkout conversion by simplifying the payment form.',
}

export type AgencyFixture = {
  agencyId: string
  slug: string
}

export async function createAgencyFixture(
  connectionString: string,
  slug: string,
): Promise<AgencyFixture> {
  const db = createDatabase(connectionString)
  const timestamp = new Date().toISOString()
  const result = await db.execute(sql`
    INSERT INTO agencies (name, slug, created_at, updated_at)
    VALUES (${`Agency ${slug}`}, ${slug}, ${timestamp}, ${timestamp})
    RETURNING id
  `)

  const agencyId = (result.rows[0] as { id: string } | undefined)?.id
  if (!agencyId) {
    throw new Error('Failed to create agency fixture')
  }

  return { agencyId, slug }
}

export async function resetDatabase(connectionString: string): Promise<void> {
  const db = createDatabase(connectionString)
  await db.execute(sql`
    DO $$ DECLARE
      table_name text;
    BEGIN
      FOR table_name IN
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public'
          AND tablename <> '__drizzle_migrations'
      LOOP
        EXECUTE format('TRUNCATE TABLE %I CASCADE', table_name);
      END LOOP;
    END $$;
  `)
  migrationsApplied = false
}

export async function withRuntimeRole<T>(
  connectionString: string,
  fn: (runtimeUrl: string) => Promise<T>,
): Promise<T> {
  const url = new URL(connectionString.replace(/^postgresql:/, 'http:'))
  url.username = 'experiment_memory_runtime'
  url.password = 'experiment_memory_runtime'
  return fn(url.toString().replace(/^http:/, 'postgresql:'))
}
