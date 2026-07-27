import * as v from 'valibot'

import { AgencyIdSchema } from '@experiment-memory/contracts'
import {
  createAgency as createAgencyRecord,
  getAgencyById,
  listAgencies,
} from '@experiment-memory/database'

import { CreateAgencyFormSchema } from '../features/agencies/agency.schemas'
import { getDatabase } from './db'

export type AgencyShellData = {
  agency: { id: string; name: string; slug: string }
  agencies: Array<{ id: string; name: string; slug: string }>
}

export async function loadAgencyShell(agencyId: string): Promise<AgencyShellData | null> {
  const parsed = v.safeParse(AgencyIdSchema, agencyId)
  if (!parsed.success) {
    return null
  }

  const db = getDatabase()
  const [agency, agencies] = await Promise.all([
    getAgencyById(db, agencyId),
    listAgencies(db),
  ])

  if (!agency) {
    return null
  }

  return {
    agency: { id: agency.id, name: agency.name, slug: agency.slug },
    agencies: agencies.map((item) => ({
      id: item.id,
      name: item.name,
      slug: item.slug,
    })),
  }
}

export async function createAgency(input: {
  name: string
  slug: string
}): Promise<{ id: string }> {
  const parsed = v.parse(CreateAgencyFormSchema, input)
  const db = getDatabase()

  try {
    const agency = await createAgencyRecord(db, parsed)
    return { id: agency.id }
  } catch (error) {
    if (error instanceof Error && /unique|duplicate/i.test(error.message)) {
      throw new Error('An agency with this slug already exists')
    }
    throw error
  }
}
