import { createFileRoute, notFound } from '@tanstack/react-router'

import { ExperimentDetailView } from '../features/experiment-detail/experiment-detail'
import { loadExperimentDetailFn, loadExperimentEvidenceFn } from '../server/functions'

export const Route = createFileRoute('/agencies/$agencyId/memory/$experimentId')({
  loader: async ({ params }) => {
    const [detail, evidence] = await Promise.all([
      loadExperimentDetailFn({
        data: { agencyId: params.agencyId, experimentId: params.experimentId },
      }),
      loadExperimentEvidenceFn({
        data: { agencyId: params.agencyId, experimentId: params.experimentId },
      }),
    ])

    if (!detail || !evidence) {
      throw notFound()
    }

    return { detail, evidence }
  },
  component: ExperimentDetailPage,
  pendingComponent: () => <p role="status">Loading experiment…</p>,
  notFoundComponent: () => (
    <main>
      <h1>Experiment not found</h1>
    </main>
  ),
})

function ExperimentDetailPage() {
  const { agencyId } = Route.useParams()
  const { detail, evidence } = Route.useLoaderData()

  return <ExperimentDetailView agencyId={agencyId} detail={detail} evidence={evidence} />
}
