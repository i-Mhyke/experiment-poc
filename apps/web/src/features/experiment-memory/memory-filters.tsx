import type { ExperimentStatus } from '@experiment-memory/contracts'

import { STATUS_OPTIONS } from './memory-search.schema'

type Filters = {
  q?: string | undefined
  status?: ExperimentStatus | undefined
  channel?: string | undefined
  tactic?: string | undefined
}

export function MemoryFilters({
  filters,
  onChange,
  onClear,
}: {
  filters: Filters
  onChange: (next: Filters) => void
  onClear: () => void
}) {
  const hasFilters = Boolean(filters.q || filters.status || filters.channel || filters.tactic)

  return (
    <div className="memory-filters">
      <label>
        Status
        <select
          aria-label="Filter by status"
          value={filters.status ?? ''}
          onChange={(event) =>
            onChange({
              ...filters,
              status: (event.target.value || undefined) as ExperimentStatus | undefined,
            })
          }
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Channel
        <input
          aria-label="Filter by channel"
          value={filters.channel ?? ''}
          onChange={(event) => onChange({ ...filters, channel: event.target.value || undefined })}
          placeholder="e.g. email"
        />
      </label>
      <label>
        Tactic
        <input
          aria-label="Filter by tactic"
          value={filters.tactic ?? ''}
          onChange={(event) => onChange({ ...filters, tactic: event.target.value || undefined })}
          placeholder="e.g. urgency"
        />
      </label>
      {hasFilters ? (
        <button type="button" className="button-secondary" onClick={onClear}>
          Clear filters
        </button>
      ) : null}
    </div>
  )
}
