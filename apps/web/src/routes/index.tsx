import { createFileRoute, Link } from '@tanstack/react-router'

import { AgencyCreateDialog } from '../features/agencies/agency-shell'
import { listAgenciesFn } from '../server/functions'

export const Route = createFileRoute('/')({
  loader: () => listAgenciesFn(),
  component: IndexPage,
})

function IndexPage() {
  const agencies = Route.useLoaderData()

  return (
    <main className="landing-page">
      <h1>Experiment Memory</h1>
      <p>Select or create an agency</p>
      <AgencyCreateDialog
        onCreated={(agencyId) => {
          window.location.href = `/agencies/${agencyId}/memory`
        }}
      />
      <ul className="agency-list">
        {agencies.map((agency) => (
          <li key={agency.id}>
            <Link
            to="/agencies/$agencyId/memory"
            params={{ agencyId: agency.id }}
            search={{ page: 1, pageSize: 25 as const }}
          >
              {agency.name}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
