import * as v from 'valibot'

import type { ExperimentStatus } from '@experiment-memory/contracts'
import { AgencyIdSchema } from '@experiment-memory/contracts'
import { searchMemoryExperiments } from '@experiment-memory/database'
import { withAgencyTransaction } from '@experiment-memory/database'

import { getDatabase } from './db'

export type MemorySearch = {
  q?: string | undefined
  status?: ExperimentStatus | undefined
  channel?: string | undefined
  tactic?: string | undefined
  page: number
  pageSize: 25
}

export type ExperimentListItem = {
  id: string
  title: string
  hypothesis: string | null
  outcomeSummary: string | null
  status: string
  sourceCount: number
  confidence: number
  updatedAt: string
}

export async function listExperiments(input: {
  agencyId: string
  search: MemorySearch
}): Promise<{ items: ExperimentListItem[]; total: number; page: number; pageSize: number }> {
  const agencyId = v.parse(AgencyIdSchema, input.agencyId)
  const page = input.search.page < 1 ? 1 : input.search.page

  const db = getDatabase()
  const result = await withAgencyTransaction(db, agencyId, async (tx) =>
    searchMemoryExperiments(tx, agencyId, {
      page,
      pageSize: input.search.pageSize,
      q: input.search.q?.trim() || undefined,
      status: input.search.status,
      channel: input.search.channel?.trim().toLowerCase() || undefined,
      tactic: input.search.tactic?.trim().toLowerCase() || undefined,
    }),
  )

  return {
    items: result.items,
    total: result.total,
    page,
    pageSize: input.search.pageSize,
  }
}
