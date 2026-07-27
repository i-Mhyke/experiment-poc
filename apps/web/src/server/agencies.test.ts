import { describe, expect, it, vi, beforeEach } from 'vitest'

import { loadAgencyShell, createAgency } from './agencies'

vi.mock('./db', () => ({
  getDatabase: () => ({}),
}))

const getAgencyById = vi.fn()
const listAgencies = vi.fn()
const createAgencyRecord = vi.fn()

vi.mock('@experiment-memory/database', () => ({
  getAgencyById: (...args: unknown[]) => getAgencyById(...args),
  listAgencies: (...args: unknown[]) => listAgencies(...args),
  createAgency: (...args: unknown[]) => createAgencyRecord(...args),
}))

const AGENCY_ID = '11111111-1111-4111-8111-111111111111'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('loadAgencyShell', () => {
  it('returns agency shell for a valid uuid', async () => {
    getAgencyById.mockResolvedValue({
      id: AGENCY_ID,
      name: 'Alpha',
      slug: 'alpha',
    })
    listAgencies.mockResolvedValue([
      { id: AGENCY_ID, name: 'Alpha', slug: 'alpha' },
    ])

    const result = await loadAgencyShell(AGENCY_ID)
    expect(result?.agency.name).toBe('Alpha')
  })

  it('returns null for malformed uuid', async () => {
    await expect(loadAgencyShell('not-a-uuid')).resolves.toBeNull()
  })

  it('returns null for unknown agency', async () => {
    getAgencyById.mockResolvedValue(null)
    listAgencies.mockResolvedValue([])
    await expect(loadAgencyShell(AGENCY_ID)).resolves.toBeNull()
  })
})

describe('createAgency', () => {
  it('rejects duplicate slug', async () => {
    createAgencyRecord.mockRejectedValue(new Error('duplicate key value violates unique constraint'))
    await expect(createAgency({ name: 'Beta', slug: 'beta' })).rejects.toThrow(
      'An agency with this slug already exists',
    )
  })
})
