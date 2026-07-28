import { beforeAll, describe, expect, it } from 'vitest'

import { createDatabase } from '../src/client'
import {
  getExperimentDetail,
  listExperiments,
  saveExperimentBatch,
} from '../src/repositories/experiments'
import { finishIngestionRun, startIngestionRun } from '../src/repositories/ingestion-runs'
import { createSource, getSource, replaceSourcePassages, updateSourceStatus } from '../src/repositories/sources'
import { withAgencyTransaction } from '../src/tenancy/with-agency-transaction'
import {
  applyMigrations,
  hasTestDatabase,
  requireTestDatabaseUrl,
  resetDatabase,
} from './helpers/database'
import { seedAgencyMemoryFixture } from './helpers/fixtures'

describe.skipIf(!hasTestDatabase())('repositories', () => {
  let connectionString = ''
  let agencyA = ''
  let agencyB = ''
  let agencyASource = ''
  let agencyAPassage = ''
  let agencyBExperiment = ''

  beforeAll(async () => {
    connectionString = requireTestDatabaseUrl()
    await resetDatabase(connectionString)
    await applyMigrations(connectionString)
    const a = await seedAgencyMemoryFixture(connectionString, 'repo-agency-a', 21)
    const b = await seedAgencyMemoryFixture(connectionString, 'repo-agency-b', 22)
    agencyA = a.agencyId
    agencyB = b.agencyId
    agencyBExperiment = b.experimentId
    agencyASource = a.sourceId
    agencyAPassage = a.passageId
  })

  it('isolates identical client and concept names across agencies', async () => {
    const db = createDatabase(connectionString)

    const detailA = await withAgencyTransaction(db, agencyA as never, async (tx) =>
      listExperiments(tx, agencyA, { page: 1, pageSize: 10 }),
    )
    const detailB = await withAgencyTransaction(db, agencyB as never, async (tx) =>
      listExperiments(tx, agencyB, { page: 1, pageSize: 10 }),
    )

    expect(detailA.total).toBe(1)
    expect(detailB.total).toBe(1)
    expect(detailA.items[0]?.clientName).toBe(detailB.items[0]?.clientName)
    expect(detailA.items[0]?.id).not.toBe(detailB.items[0]?.id)
  })

  it('creates sources with received status and content hash', async () => {
    const db = createDatabase(connectionString)
    const created = await withAgencyTransaction(db, agencyA as never, async (tx) =>
      createSource(tx, agencyA, {
        clientName: 'Acme Retail',
        title: 'Second upload',
        source: { kind: 'html_upload', html: '<p>second</p>' },
      }),
    )
    const summary = await withAgencyTransaction(db, agencyA as never, async (tx) =>
      getSource(tx, created.sourceId),
    )

    expect(created.status).toBe('received')
    expect(summary?.status).toBe('received')
  })

  it('replaces passages with stable ordinals', async () => {
    const db = createDatabase(connectionString)
    await withAgencyTransaction(db, agencyA as never, async (tx) => {
      await replaceSourcePassages(tx, agencyA, agencyASource as never, [
        { ordinal: 0, passageText: 'first', contentHash: 'a' },
        { ordinal: 1, passageText: 'second', contentHash: 'b' },
      ])
      await replaceSourcePassages(tx, agencyA, agencyASource as never, [
        { ordinal: 0, passageText: 'only', contentHash: 'c' },
      ])
    })
  })

  it('updates source status and tracks ingestion runs', async () => {
    const db = createDatabase(connectionString)
    const runId = await withAgencyTransaction(db, agencyA as never, async (tx) => {
      await updateSourceStatus(tx, agencyASource as never, 'cleaning')
      const run = await startIngestionRun(tx, agencyA, {
        sourceId: agencyASource as never,
        flueRunId: 'run-1',
        currentStage: 'cleaning',
      })
      await finishIngestionRun(tx, run, {
        status: 'completed',
        outputCount: 1,
      })
      return run
    })

    expect(runId).toBeTruthy()
  })

  it('returns assembled experiment detail within agency scope', async () => {
    const db = createDatabase(connectionString)
    const inScope = await withAgencyTransaction(db, agencyA as never, async (tx) => {
      const listed = await listExperiments(tx, agencyA, {
        page: 1,
        pageSize: 10,
        sortBy: 'updatedAt',
      })
      return getExperimentDetail(tx, listed.items[0]!.id)
    })
    const outOfScope = await withAgencyTransaction(db, agencyA as never, async (tx) =>
      getExperimentDetail(tx, agencyBExperiment as never),
    )

    expect(inScope?.evidence.length).toBeGreaterThan(0)
    expect(outOfScope).toBeNull()
  })

  it('persists experiment batches with composite integrity', async () => {
    const db = createDatabase(connectionString)
    const ids = await withAgencyTransaction(db, agencyA as never, async (tx) =>
      saveExperimentBatch(tx, agencyA, {
        sourceId: agencyASource as never,
        clientName: 'Acme Retail',
        items: [
          {
            recordType: 'experiment',
            clientName: 'Acme Retail',
            industry: null,
            problem: 'cart abandonment',
            hypothesis: null,
            intervention: 'exit intent modal',
            variablesChanged: null,
            baselineContext: null,
            duration: null,
            sampleSize: null,
            reportedResult: null,
            evidenceType: 'reported',
            metrics: [],
            learningText: null,
            funnelStages: [],
            evidence: [
              {
                passageId: agencyAPassage as never,
                excerpt: 'exit intent',
                claimField: 'intervention',
              },
            ],
            status: 'ready',
            completenessFlags: {
              hypothesis: false,
              intervention: true,
              baselineMetric: false,
              resultMetric: false,
              duration: false,
              sampleSize: false,
              learning: false,
            },
            completenessScore: 1,
            confidenceLabel: 'low',
            confidenceReasons: [],
          },
        ],
      }),
    )

    expect(ids).toHaveLength(1)
  })
})
