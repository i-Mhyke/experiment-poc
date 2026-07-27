import { createFileRoute } from '@tanstack/react-router'

import { CROPatterns } from '../features/cro-patterns/cro-patterns'
import { loadPatternsFn } from '../server/functions'

export const Route = createFileRoute('/agencies/$agencyId/patterns')({
  loader: async ({ params }) => loadPatternsFn({ data: { agencyId: params.agencyId } }),
  component: PatternsPage,
  pendingComponent: () => <p role="status">Loading patterns…</p>,
  errorComponent: ({ reset }) => (
    <div className="error-panel">
      <p>Could not load patterns.</p>
      <button type="button" onClick={reset}>
        Retry
      </button>
    </div>
  ),
})

function PatternsPage() {
  const { agencyId } = Route.useParams()
  const data = Route.useLoaderData()

  return <CROPatterns agencyId={agencyId} data={data} />
}
