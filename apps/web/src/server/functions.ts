import { createServerFn } from '@tanstack/react-start'

export const listAgenciesFn = createServerFn({ method: 'GET' }).handler(async () => {
  const { getDatabase } = await import('./db')
  const { listAgencies } = await import('@experiment-memory/database')
  const db = getDatabase()
  const agencies = await listAgencies(db)
  return agencies.map((agency) => ({
    id: agency.id,
    name: agency.name,
    slug: agency.slug,
  }))
})

export const loadAgencyShellFn = createServerFn({ method: 'GET' })
  .validator((data: { agencyId: string }) => data)
  .handler(async ({ data }) => {
    const { loadAgencyShell } = await import('./agencies')
    return loadAgencyShell(data.agencyId)
  })

export const createAgencyFn = createServerFn({ method: 'POST' })
  .validator((data: { name: string; slug: string }) => data)
  .handler(async ({ data }) => {
    const { createAgency } = await import('./agencies')
    return createAgency(data)
  })

export const listExperimentsFn = createServerFn({ method: 'GET' })
  .validator((data: { agencyId: string; search: import('./experiments').MemorySearch }) => data)
  .handler(async ({ data }) => {
    const { listExperiments } = await import('./experiments')
    return listExperiments(data)
  })

export const loadExperimentDetailFn = createServerFn({ method: 'GET' })
  .validator((data: { agencyId: string; experimentId: string }) => data)
  .handler(async ({ data }) => {
    const { loadExperimentDetail } = await import('./experiment-detail')
    return loadExperimentDetail(data.agencyId, data.experimentId)
  })

export const loadExperimentEvidenceFn = createServerFn({ method: 'GET' })
  .validator((data: { agencyId: string; experimentId: string }) => data)
  .handler(async ({ data }) => {
    const { loadExperimentEvidence } = await import('./experiment-evidence')
    return loadExperimentEvidence(data.agencyId, data.experimentId)
  })

export const loadPatternsFn = createServerFn({ method: 'GET' })
  .validator((data: { agencyId: string }) => data)
  .handler(async ({ data }) => {
    const { loadPatterns } = await import('./patterns')
    return loadPatterns(data.agencyId)
  })

export const persistSourceFn = createServerFn({ method: 'POST' })
  .validator((data: import('./sources').CreateSourceInput) => data)
  .handler(async ({ data }) => {
    const { persistSource } = await import('./sources')
    return persistSource(data)
  })
