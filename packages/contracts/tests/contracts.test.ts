import { describe, expect, it } from 'vitest'
import * as v from 'valibot'

import {
  AgencyIdSchema,
  AskMemoryOutputSchema,
  CreateSourceInputSchema,
  ExperimentCandidateSchema,
  ExperimentIdSchema,
  SourceIdSchema,
} from '../src/index'

describe('branded UUID IDs', () => {
  it('rejects arbitrary strings', () => {
    expect(v.safeParse(AgencyIdSchema, 'not-a-uuid').success).toBe(false)
    expect(v.safeParse(SourceIdSchema, '123').success).toBe(false)
    expect(v.safeParse(ExperimentIdSchema, '').success).toBe(false)
  })

  it('accepts valid UUIDs', () => {
    const id = '550e8400-e29b-41d4-a716-446655440000'
    expect(v.safeParse(AgencyIdSchema, id).success).toBe(true)
  })
})

describe('CreateSourceInputSchema', () => {
  it('accepts html_upload with html only', () => {
    const result = v.safeParse(CreateSourceInputSchema, {
      kind: 'html_upload',
      html: '<p>case study</p>',
    })
    expect(result.success).toBe(true)
  })

  it('accepts url with http(s) URL only', () => {
    const result = v.safeParse(CreateSourceInputSchema, {
      kind: 'url',
      url: 'https://example.com/case-study',
    })
    expect(result.success).toBe(true)
  })

  it('rejects missing html on html_upload', () => {
    const result = v.safeParse(CreateSourceInputSchema, {
      kind: 'html_upload',
    })
    expect(result.success).toBe(false)
  })

  it('rejects non-http URL schemes', () => {
    const result = v.safeParse(CreateSourceInputSchema, {
      kind: 'url',
      url: 'ftp://example.com/case-study',
    })
    expect(result.success).toBe(false)
  })
})

describe('ExperimentCandidateSchema', () => {
  it('keeps nullable fields nullable', () => {
    const result = v.safeParse(ExperimentCandidateSchema, {
      recordType: 'experiment',
      clientName: null,
      industry: null,
      problem: 'Low checkout completion',
      hypothesis: null,
      intervention: 'Simplified checkout',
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
          passageId: '550e8400-e29b-41d4-a716-446655440001',
          excerpt: 'conversion increased 12%',
          claimField: 'reportedResult',
        },
      ],
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.output.hypothesis).toBeNull()
      expect(result.output.duration).toBeNull()
    }
  })
})

describe('AskMemoryOutputSchema', () => {
  const experimentId = '550e8400-e29b-41d4-a716-446655440010'
  const passageId = '550e8400-e29b-41d4-a716-446655440011'

  it('requires experiment and passage IDs on findings', () => {
    const missingIds = v.safeParse(AskMemoryOutputSchema, {
      status: 'success',
      summary: 'Checkout tests improved conversion.',
      findings: [
        {
          summary: 'Simplified checkout helped.',
          experimentIds: [],
          passageIds: [],
          evidenceType: 'reported',
        },
      ],
      overallPattern: 'Checkout simplification',
      evidenceStrength: 'high',
      evidenceGaps: [],
    })
    expect(missingIds.success).toBe(false)

    const valid = v.safeParse(AskMemoryOutputSchema, {
      status: 'success',
      summary: 'Checkout tests improved conversion.',
      findings: [
        {
          summary: 'Simplified checkout helped.',
          experimentIds: [experimentId],
          passageIds: [passageId],
          evidenceType: 'reported',
        },
      ],
      overallPattern: 'Checkout simplification',
      evidenceStrength: 'high',
      evidenceGaps: [],
    })
    expect(valid.success).toBe(true)
  })
})
