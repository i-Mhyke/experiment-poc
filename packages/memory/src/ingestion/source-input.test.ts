import { describe, expect, it } from 'vitest'

import * as v from 'valibot'

import { AgencyIdSchema } from '@experiment-memory/contracts'

import {
  assertAgencyScope,
  normalizeCreateSourceRequest,
  SourceInputError,
} from './source-input'

const agencyId = v.parse(AgencyIdSchema, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')

describe('normalizeCreateSourceRequest', () => {
  it('accepts HTML upload input by default', () => {
    const result = normalizeCreateSourceRequest({
      agencyId,
      clientName: '  Acme  ',
      title: '  Case Study ',
      source: {
        kind: 'html_upload',
        html: '<html><body>hello</body></html>',
      },
    })

    expect(result.clientName).toBe('Acme')
    expect(result.title).toBe('Case Study')
    expect(result.source.kind).toBe('html_upload')
    if (result.source.kind === 'html_upload') {
      expect(result.source.html).toBe('<html><body>hello</body></html>')
    }
  })

  it('accepts URL input', () => {
    const result = normalizeCreateSourceRequest({
      agencyId,
      clientName: 'Acme',
      source: {
        kind: 'url',
        url: 'https://example.com/case-study',
      },
    })

    expect(result.source).toEqual({
      kind: 'url',
      url: 'https://example.com/case-study',
    })
  })

  it('rejects both HTML and URL when encoded as invalid source shape', () => {
    expect(() =>
      normalizeCreateSourceRequest({
        agencyId,
        clientName: 'Acme',
        source: {
          kind: 'html_upload',
          html: '<html></html>',
          url: 'https://example.com',
        },
      }),
    ).toThrow(SourceInputError)
  })

  it('rejects neither HTML nor URL', () => {
    expect(() =>
      normalizeCreateSourceRequest({
        agencyId,
        clientName: 'Acme',
        source: {
          kind: 'url',
        },
      }),
    ).toThrow(SourceInputError)
  })

  it('rejects oversized HTML', () => {
    expect(() =>
      normalizeCreateSourceRequest({
        agencyId,
        clientName: 'Acme',
        source: {
          kind: 'html_upload',
          html: 'a'.repeat(2_097_153),
        },
      }),
    ).toThrow(SourceInputError)
  })

  it('rejects invalid URLs', () => {
    expect(() =>
      normalizeCreateSourceRequest({
        agencyId,
        clientName: 'Acme',
        source: {
          kind: 'url',
          url: 'not-a-url',
        },
      }),
    ).toThrow(SourceInputError)
  })
})

describe('assertAgencyScope', () => {
  it('rejects caller and request agency mismatch', () => {
    const otherAgencyId = v.parse(AgencyIdSchema, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')

    expect(() => assertAgencyScope(agencyId, otherAgencyId)).toThrow(SourceInputError)
  })
})
