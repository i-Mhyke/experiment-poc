import { describe, expect, it, vi, beforeEach } from 'vitest'

import { listExperiments } from './experiments'

const searchMemoryExperiments = vi.fn()

vi.mock('./db', () => ({
  getDatabase: () => ({}),
}))

vi.mock('@experiment-memory/database', () => ({
  withAgencyTransaction: async (_db: unknown, _agencyId: string, fn: (tx: unknown) => Promise<unknown>) =>
    fn({}),
  searchMemoryExperiments: (...args: unknown[]) => searchMemoryExperiments(...args),
}))

const AGENCY_ID = '11111111-1111-4111-8111-111111111111'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('listExperiments', () => {
  it('applies defaults and trims query text', async () => {
    searchMemoryExperiments.mockResolvedValue({ items: [], total: 0 })

    await listExperiments({
      agencyId: AGENCY_ID,
      search: { page: 1, pageSize: 25, q: '  checkout  ' },
    })

    expect(searchMemoryExperiments).toHaveBeenCalledWith(
      expect.anything(),
      AGENCY_ID,
      expect.objectContaining({ q: 'checkout', page: 1, pageSize: 25 }),
    )
  })

  it('normalizes invalid page to 1', async () => {
    searchMemoryExperiments.mockResolvedValue({ items: [], total: 0 })
    const result = await listExperiments({
      agencyId: AGENCY_ID,
      search: { page: 0, pageSize: 25 },
    })
    expect(result.page).toBe(1)
  })
})
