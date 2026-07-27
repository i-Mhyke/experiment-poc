import { useState } from 'react'

import type { PatternRow, PatternsData, RelationshipPattern } from '../../server/patterns'

export function PatternSummary({ totals }: { totals: PatternsData['totals'] }) {
  return (
    <div className="pattern-summary">
      <article>
        <h3>Experiments</h3>
        <p>{totals.experiments}</p>
      </article>
      <article>
        <h3>Sources</h3>
        <p>{totals.sources}</p>
      </article>
      <article>
        <h3>Published</h3>
        <p>{totals.published}</p>
      </article>
    </div>
  )
}

function PatternBar({
  label,
  count,
  positive,
  negative,
  max,
}: {
  label: string
  count: number
  positive: number
  negative: number
  max: number
}) {
  const width = max > 0 ? `${(count / max) * 100}%` : '0%'

  return (
    <div className="pattern-row">
      <div className="pattern-row-head">
        <span>{label}</span>
        <span>
          {count} experiments · {positive} positive · {negative} negative
        </span>
      </div>
      <div className="pattern-bar-track">
        <div
          className="pattern-bar-fill"
          style={{ width }}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={max}
          aria-valuenow={count}
          aria-label={`${label}: ${count} experiments`}
        />
      </div>
    </div>
  )
}

function PatternRowItem({
  row,
  max,
  agencyId,
}: {
  row: PatternRow
  max: number
  agencyId: string
}) {
  const [open, setOpen] = useState(false)

  return (
    <li>
      <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <PatternBar
          label={row.label}
          count={row.experimentCount}
          positive={row.positiveCount}
          negative={row.negativeCount}
          max={max}
        />
      </button>
      {open ? (
        <ul>
          {row.experimentIds.map((experimentId) => (
            <li key={experimentId}>
              <a href={`/agencies/${agencyId}/memory/${experimentId}`}>{experimentId}</a>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  )
}

export function PatternList({
  kind,
  rows,
  agencyId,
}: {
  kind: string
  rows: PatternRow[]
  agencyId: string
}) {
  const max = rows[0]?.experimentCount ?? 0

  if (rows.length === 0) {
    return (
      <section>
        <h3>{kind}</h3>
        <p>No repeated patterns yet</p>
      </section>
    )
  }

  return (
    <section>
      <h3>{kind}</h3>
      <ul className="pattern-list">
        {rows.map((row) => (
          <PatternRowItem key={row.key} row={row} max={max} agencyId={agencyId} />
        ))}
      </ul>
    </section>
  )
}

export function RelationshipList({ items }: { items: RelationshipPattern[] }) {
  if (items.length === 0) {
    return null
  }

  return (
    <section>
      <h3>Relationships</h3>
      <ul>
        {items.map((item) => (
          <li key={`${item.relation}-${item.targetLabel}`}>
            {item.relation}: {item.sourceLabel} → {item.targetLabel} ({item.experimentCount})
          </li>
        ))}
      </ul>
    </section>
  )
}

export function CROPatterns({ agencyId, data }: { agencyId: string; data: PatternsData }) {
  return (
    <section className="cro-patterns">
      <header className="section-header">
        <h2>CRO patterns</h2>
        <p className="lede">
          Descriptive counts from imported case studies, not causal conclusions.
        </p>
      </header>
      <PatternSummary totals={data.totals} />
      <PatternList kind="Tactics" rows={data.tactics} agencyId={agencyId} />
      <PatternList kind="Channels" rows={data.channels} agencyId={agencyId} />
      <PatternList kind="Outcomes" rows={data.outcomes} agencyId={agencyId} />
      <RelationshipList items={data.relationships} />
    </section>
  )
}
