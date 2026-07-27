import { createFileRoute, useNavigate } from '@tanstack/react-router'

import { ExperimentLibrary } from '../features/experiment-memory/experiment-library'
import { parseMemorySearch } from '../features/experiment-memory/memory-search.schema'
import { listExperimentsFn } from '../server/functions'

export const Route = createFileRoute('/agencies/$agencyId/memory')({
  validateSearch: parseMemorySearch,
  loaderDeps: ({ search }) => ({ search }),
  loader: async ({ params, deps }) =>
    listExperimentsFn({
      data: {
        agencyId: params.agencyId,
        search: deps.search,
      },
    }),
  component: MemoryPage,
  pendingComponent: () => <p role="status">Loading experiment library…</p>,
  errorComponent: ({ reset }) => (
    <div className="error-panel">
      <p>Could not load experiments.</p>
      <button type="button" onClick={reset}>
        Retry
      </button>
    </div>
  ),
})

function MemoryPage() {
  const data = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = useNavigate()
  const { agencyId } = Route.useParams()

  return (
    <ExperimentLibrary
      agencyId={agencyId}
      search={search}
      data={data}
      onSearchChange={(next) => {
        void navigate({
          to: '/agencies/$agencyId/memory',
          params: { agencyId },
          search: next,
        })
      }}
    />
  )
}
