import { createFileRoute, notFound, Outlet } from '@tanstack/react-router'

import { AgencyShell } from '../features/agencies/agency-shell'
import { loadAgencyShellFn } from '../server/functions'

export const Route = createFileRoute('/agencies/$agencyId')({
  loader: async ({ params }) => {
    const shell = await loadAgencyShellFn({ data: { agencyId: params.agencyId } })
    if (!shell) {
      throw notFound()
    }
    return shell
  },
  component: AgencyLayout,
  notFoundComponent: () => (
    <main>
      <h1>Agency not found</h1>
    </main>
  ),
  errorComponent: ({ error, reset }) => (
    <main>
      <h1>Could not load agency</h1>
      <p>{error.message}</p>
      <button type="button" onClick={reset}>
        Retry
      </button>
    </main>
  ),
})

function AgencyLayout() {
  const shell = Route.useLoaderData()

  return (
    <AgencyShell agency={shell.agency} agencies={shell.agencies}>
      <Outlet />
    </AgencyShell>
  )
}
