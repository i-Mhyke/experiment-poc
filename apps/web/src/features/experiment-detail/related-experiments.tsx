import { Link } from '@tanstack/react-router'

import type { RelatedExperimentItem } from '../../server/experiment-evidence'

export function RelatedExperiments({
  agencyId,
  items,
}: {
  agencyId: string
  items: RelatedExperimentItem[]
}) {
  if (items.length === 0) {
    return (
      <section className="related-experiments">
        <h3>Related experiments</h3>
        <p>No graph relationships found yet.</p>
      </section>
    )
  }

  return (
    <section className="related-experiments">
      <h3>Related experiments</h3>
      <ul>
        {items.map((item) => (
          <li key={item.experimentId}>
            <Link
              to="/agencies/$agencyId/memory/$experimentId"
              params={{ agencyId, experimentId: item.experimentId }}
              search={{ page: 1, pageSize: 25 as const }}
            >
              {item.title}
            </Link>
            <p>
              {item.relation} · {item.sharedLabel}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
