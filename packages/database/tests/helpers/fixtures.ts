import type { AgencyId, ExperimentId, PassageId, SourceId } from '@experiment-memory/contracts'
import { sql } from 'drizzle-orm'

import { createDatabase } from '../../src/client'
import { saveExperimentBatch } from '../../src/repositories/experiments'
import { createSource, replaceSourcePassages } from '../../src/repositories/sources'
import { withAgencyTransaction } from '../../src/tenancy/with-agency-transaction'

import {
  fixtureVector,
  SHARED_FIXTURE,
  type AgencyFixture,
} from './database'

export type SeededAgencyFixture = AgencyFixture & {
  sourceId: SourceId
  passageId: PassageId
  experimentId: ExperimentId
  vector: number[]
}

export async function seedAgencyMemoryFixture(
  connectionString: string,
  slug: string,
  vectorSeed: number,
): Promise<SeededAgencyFixture> {
  const db = createDatabase(connectionString)
  const timestamp = new Date().toISOString()
  const vector = fixtureVector(vectorSeed)

  const agencyResult = await db.execute(sql`
    INSERT INTO agencies (name, slug, created_at, updated_at)
    VALUES (${`Agency ${slug}`}, ${slug}, ${timestamp}, ${timestamp})
    RETURNING id
  `)
  const agencyId = (agencyResult.rows[0] as { id: string }).id as AgencyId

  let sourceId!: SourceId
  let passageId!: PassageId
  let experimentId!: ExperimentId

  await withAgencyTransaction(db, agencyId, async (tx) => {
    const source = await createSource(tx, agencyId, {
      clientName: SHARED_FIXTURE.clientName,
      title: `${slug} source`,
      source: {
        kind: 'html_upload',
        html: `<p>${SHARED_FIXTURE.passageText}</p>`,
      },
    })
    sourceId = source.sourceId

    await replaceSourcePassages(tx, agencyId, sourceId, [
      {
        ordinal: 0,
        passageText: SHARED_FIXTURE.passageText,
        contentHash: `${slug}-passage`,
        embedding: vector,
        embeddingModel: 'test-fixture',
        embeddingDimensions: 1536,
        embeddingVersion: 'v1',
        embeddedAt: timestamp,
      },
    ])

    const passageRows = await tx.execute(sql`
      SELECT id FROM source_passages
      WHERE agency_id = ${agencyId}::uuid AND source_id = ${sourceId}::uuid
      LIMIT 1
    `)
    passageId = (passageRows.rows[0] as { id: string }).id as PassageId

    const experimentIds = await saveExperimentBatch(tx, agencyId, {
      sourceId,
      clientName: SHARED_FIXTURE.clientName,
      items: [
        {
          recordType: 'experiment',
          clientName: SHARED_FIXTURE.clientName,
          industry: 'retail',
          problem: SHARED_FIXTURE.problem,
          hypothesis: 'Simplifying checkout increases conversion',
          intervention: 'Shortened payment form',
          variablesChanged: 'form fields',
          baselineContext: 'mobile checkout',
          duration: '14 days',
          sampleSize: '10000',
          reportedResult: '+12% conversion',
          evidenceType: 'reported',
          metrics: [
            {
              name: SHARED_FIXTURE.metric,
              direction: 'increase',
              baselineValue: '2.1%',
              baselineText: null,
              resultValue: '2.35%',
              resultText: null,
              unit: '%',
              reportedChange: '+12%',
              evidenceType: 'reported',
              evidence: [],
            },
          ],
          learningText: 'Shorter forms improve mobile conversion.',
          funnelStages: ['acquisition'],
          evidence: [
            {
              passageId,
              excerpt: SHARED_FIXTURE.passageText,
              claimField: 'reportedResult',
            },
          ],
          status: 'ready',
          completenessFlags: {
            hypothesis: true,
            intervention: true,
            baselineMetric: true,
            resultMetric: true,
            duration: true,
            sampleSize: true,
            learning: true,
          },
          completenessScore: 7,
          confidenceLabel: 'high',
          confidenceReasons: ['fixture seed'],
        },
      ],
    })
    experimentId = experimentIds[0]!

    await tx.execute(sql`
      UPDATE experiments
      SET
        search_document = ${`${SHARED_FIXTURE.problem} ${SHARED_FIXTURE.metric}`},
        embedding = ${`[${vector.join(',')}]`}::vector,
        status = 'ready'
      WHERE agency_id = ${agencyId}::uuid AND id = ${experimentId}::uuid
    `)
  })

  return {
    agencyId,
    slug,
    sourceId,
    passageId,
    experimentId,
    vector,
  }
}
