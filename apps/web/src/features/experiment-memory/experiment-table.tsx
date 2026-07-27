import { Link } from '@tanstack/react-router'

import { formatConfidence, formatDate, statusLabel } from '../../lib/format'
import type { ExperimentListItem } from '../../server/experiments'

export function ExperimentTable({
  agencyId,
  items,
}: {
  agencyId: string
  items: ExperimentListItem[]
}) {
  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">Experiment</th>
            <th scope="col">Hypothesis</th>
            <th scope="col">Outcome</th>
            <th scope="col">Status</th>
            <th scope="col">Sources</th>
            <th scope="col">Confidence</th>
            <th scope="col">Updated</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <th scope="row" className="sticky-col">
                <Link
                  to="/agencies/$agencyId/memory/$experimentId"
                  params={{ agencyId, experimentId: item.id }}
                  search={{ page: 1, pageSize: 25 as const }}
                >
                  {item.title}
                </Link>
              </th>
              <td>{item.hypothesis ?? '—'}</td>
              <td>{item.outcomeSummary ?? '—'}</td>
              <td>
                <span className={`status-pill status-${item.status}`}>
                  {statusLabel(item.status)}
                </span>
              </td>
              <td>{item.sourceCount}</td>
              <td>
                <span aria-label={formatConfidence(item.confidence)}>
                  {item.confidence}%
                </span>
              </td>
              <td>{formatDate(item.updatedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
