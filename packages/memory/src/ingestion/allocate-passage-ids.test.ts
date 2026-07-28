import { describe, expect, it } from 'vitest'
import * as v from 'valibot'

import { ExperimentCandidateSchema, PassageIdSchema, SourceIdSchema } from '@experiment-memory/contracts'
import { allocatePassageIds } from './allocate-passage-ids'
import type { PassageDraft } from './segment-passages'

describe('allocatePassageIds', () => {
  it('assigns stable UUID passage IDs before extraction', () => {
    const sourceId = v.parse(SourceIdSchema, '660e8400-e29b-41d4-a716-446655440001')
    const drafts: PassageDraft[] = [
      {
        sourceId,
        ordinal: 0,
        headingPath: 'Intro',
        locationLabel: 'intro:passage-1',
        passageText: 'Conversion increased 12%.',
        contentHash: 'hash-0',
        blockOrdinals: [0],
      },
      {
        sourceId,
        ordinal: 1,
        headingPath: 'Results',
        locationLabel: 'results:passage-2',
        passageText: 'Checkout completion improved.',
        contentHash: 'hash-1',
        blockOrdinals: [1],
      },
    ]

    const identified = allocatePassageIds(drafts)
    expect(identified).toHaveLength(2)
    for (const passage of identified) {
      expect(v.safeParse(PassageIdSchema, passage.id).success).toBe(true)
    }

    const candidate = v.parse(ExperimentCandidateSchema, {
      recordType: 'experiment',
      clientName: 'Acme',
      industry: null,
      problem: 'Low checkout completion',
      hypothesis: null,
      intervention: 'Shortened checkout form',
      variablesChanged: null,
      baselineContext: null,
      duration: null,
      sampleSize: null,
      reportedResult: '+12% conversion',
      evidenceType: 'reported',
      metrics: [],
      learningText: null,
      funnelStages: [],
      evidence: [
        {
          passageId: identified[0]!.id,
          excerpt: '+12% conversion',
          claimField: 'reportedResult',
        },
      ],
    })

    expect(candidate.evidence[0]?.passageId).toBe(identified[0]!.id)
  })
})
