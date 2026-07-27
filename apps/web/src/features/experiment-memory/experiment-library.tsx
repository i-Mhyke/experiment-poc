import { useNavigate } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'

import type { ExperimentListItem } from '../../server/experiments'
import { ExperimentTable } from './experiment-table'
import { ImportSourceDrawer } from './import-source-drawer'
import { MemoryEmptyState } from './memory-empty-state'
import { MemoryFilters } from './memory-filters'
import { MEMORY_PAGE_SIZE, type MemorySearch } from './memory-search.schema'

export function ExperimentLibrary({
  agencyId,
  search,
  data,
  isLoading,
  error,
  onRetry,
  onSearchChange,
}: {
  agencyId: string
  search: MemorySearch
  data: { items: ExperimentListItem[]; total: number; page: number; pageSize: number } | null
  isLoading?: boolean
  error?: string | null
  onRetry?: () => void
  onSearchChange: (next: MemorySearch) => void
}) {
  const navigate = useNavigate()
  const [query, setQuery] = useState(search.q ?? '')
  const totalPages = useMemo(
    () => Math.max(1, Math.ceil((data?.total ?? 0) / MEMORY_PAGE_SIZE)),
    [data?.total],
  )

  useEffect(() => {
    const handle = window.setTimeout(() => {
      if ((search.q ?? '') !== query) {
        onSearchChange({ ...search, q: query || undefined, page: 1 })
      }
    }, 300)
    return () => window.clearTimeout(handle)
  }, [query, onSearchChange, search])

  return (
    <section className="experiment-library">
      <header className="section-header">
        <div>
          <h2>Experiment memory</h2>
          <p className="lede">Scan imported case studies and open evidence-backed experiments.</p>
        </div>
        <ImportSourceButton agencyId={agencyId} />
      </header>

      <div className="memory-toolbar">
        <label className="search-input">
          <span className="visually-hidden">Search experiments</span>
          <input
            aria-label="Search experiments"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search hypothesis or problem"
          />
        </label>
        <MemoryFilters
          filters={search}
          onChange={(filters) =>
            onSearchChange({
              ...search,
              ...filters,
              page: 1,
            })
          }
          onClear={() =>
            onSearchChange({
              page: 1,
              pageSize: MEMORY_PAGE_SIZE,
            })
          }
        />
      </div>

      {isLoading ? <p role="status">Loading experiments…</p> : null}
      {error ? (
        <div className="error-panel">
          <p>{error}</p>
          {onRetry ? (
            <button type="button" onClick={onRetry}>
              Retry
            </button>
          ) : null}
        </div>
      ) : null}

      {!isLoading && !error && data && data.items.length === 0 ? <MemoryEmptyState /> : null}
      {!isLoading && !error && data && data.items.length > 0 ? (
        <>
          <ExperimentTable agencyId={agencyId} items={data.items} />
          <nav className="pagination" aria-label="Experiment pages">
            <button
              type="button"
              disabled={search.page <= 1}
              onClick={() => onSearchChange({ ...search, page: search.page - 1 })}
            >
              Previous
            </button>
            <span>
              Page {search.page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={search.page >= totalPages}
              onClick={() => onSearchChange({ ...search, page: search.page + 1 })}
            >
              Next
            </button>
          </nav>
        </>
      ) : null}
    </section>
  )
}

function ImportSourceButton({ agencyId }: { agencyId: string }) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Import source
      </button>
      <ImportSourceDrawer
        agencyId={agencyId}
        open={open}
        onOpenChange={setOpen}
        onComplete={(experimentIds) => {
          if (experimentIds.length === 1) {
            void navigate({
              to: '/agencies/$agencyId/memory/$experimentId',
              params: { agencyId, experimentId: experimentIds[0]! },
              search: { page: 1, pageSize: 25 as const },
            })
          } else {
            setOpen(false)
          }
        }}
      />
    </>
  )
}
