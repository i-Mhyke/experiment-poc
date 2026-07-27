import { eq } from 'drizzle-orm'

import type { Agency, AgencyId, CreateAgencyInput } from '@experiment-memory/contracts'

import type { Database } from '../client'
import { agencies } from '../schema'

function nowIso(): string {
  return new Date().toISOString()
}

export async function createAgency(
  db: Database,
  input: CreateAgencyInput,
): Promise<Agency> {
  const timestamp = nowIso()
  const [row] = await db
    .insert(agencies)
    .values({
      name: input.name,
      slug: input.slug,
      createdAt: timestamp,
      updatedAt: timestamp,
    })
    .returning()

  if (!row) {
    throw new Error('Failed to create agency')
  }

  return {
    id: row.id as AgencyId,
    name: row.name,
    slug: row.slug,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export async function listAgencies(db: Database): Promise<Agency[]> {
  const rows = await db.select().from(agencies).orderBy(agencies.name)
  return rows.map((row) => ({
    id: row.id as AgencyId,
    name: row.name,
    slug: row.slug,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }))
}

export async function getAgencyById(
  db: Database,
  agencyId: string,
): Promise<Agency | null> {
  const [row] = await db.select().from(agencies).where(eq(agencies.id, agencyId))
  if (!row) {
    return null
  }

  return {
    id: row.id as AgencyId,
    name: row.name,
    slug: row.slug,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}
