import * as v from 'valibot'

import type { ExperimentStatus } from '@experiment-memory/contracts'
import { ExperimentStatusSchema } from '@experiment-memory/contracts'

export const MEMORY_PAGE_SIZE = 25 as const

export const MemorySearchSchema = v.object({
  q: v.optional(v.pipe(v.string(), v.trim())),
  status: v.optional(ExperimentStatusSchema),
  channel: v.optional(v.pipe(v.string(), v.trim())),
  tactic: v.optional(v.pipe(v.string(), v.trim())),
  page: v.optional(v.pipe(v.number(), v.minValue(1)), 1),
  pageSize: v.optional(v.literal(MEMORY_PAGE_SIZE), MEMORY_PAGE_SIZE),
})

export type MemorySearch = v.InferOutput<typeof MemorySearchSchema> & {
  pageSize: typeof MEMORY_PAGE_SIZE
}

export function parseMemorySearch(search: Record<string, unknown>): MemorySearch {
  const parsed = v.safeParse(MemorySearchSchema, {
    q: typeof search.q === 'string' ? search.q : undefined,
    status: typeof search.status === 'string' ? search.status : undefined,
    channel: typeof search.channel === 'string' ? search.channel : undefined,
    tactic: typeof search.tactic === 'string' ? search.tactic : undefined,
    page: typeof search.page === 'number' ? search.page : Number(search.page ?? 1),
    pageSize: MEMORY_PAGE_SIZE,
  })

  if (!parsed.success) {
    return { page: 1, pageSize: MEMORY_PAGE_SIZE }
  }

  return {
    ...parsed.output,
    pageSize: MEMORY_PAGE_SIZE,
  }
}

export const STATUS_OPTIONS: Array<{ value: ExperimentStatus; label: string }> = [
  { value: 'ready', label: 'Published' },
  { value: 'needs_review', label: 'Needs review' },
  { value: 'rejected', label: 'Rejected' },
]
