import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import * as v from 'valibot'

import { SourceIdSchema } from '@experiment-memory/contracts'

import { prepareSourceForExtraction } from '../src/ingestion/index'

const fixtureDir = join(
  dirname(fileURLToPath(import.meta.url)),
  'fixtures/case-studies',
)

const sourceId = v.parse(SourceIdSchema, '44444444-4444-4444-8444-444444444444')

function loadFixture(name: string): string {
  return readFileSync(join(fixtureDir, `${name}.html`), 'utf8')
}

describe('prepareSourceForExtraction', () => {
  it('retains reported metrics and location labels for complete case studies', () => {
    const prepared = prepareSourceForExtraction(loadFixture('complete'), {
      sourceId,
      url: 'https://example.com/complete',
    })

    expect(prepared.document.cleanedText).toContain('21.4%')
    expect(prepared.document.cleanedText).toContain('85,000 visitors')
    expect(prepared.passages.length).toBeGreaterThan(0)
    expect(prepared.passages[0]?.locationLabel).toMatch(/:passage-1$/)
  })

  it('exposes missing experimental context for incomplete case studies', () => {
    const prepared = prepareSourceForExtraction(loadFixture('incomplete'), { sourceId })

    expect(prepared.document.cleanedText).not.toContain('hypothesis')
    expect(prepared.document.cleanedText).not.toContain('sample size')
    expect(prepared.passages.length).toBeGreaterThan(0)
  })

  it('still yields passages for non-experiment pages', () => {
    const prepared = prepareSourceForExtraction(loadFixture('no-experiment'), { sourceId })

    expect(prepared.passages.length).toBeGreaterThan(0)
    expect(prepared.document.cleanedText).toContain('opened a new office')
  })

  it('produces identical hashes for the same fixture on repeat runs', () => {
    const first = prepareSourceForExtraction(loadFixture('complete'), { sourceId })
    const second = prepareSourceForExtraction(loadFixture('complete'), { sourceId })

    expect(first.passages.map((passage) => passage.contentHash)).toEqual(
      second.passages.map((passage) => passage.contentHash),
    )
  })
})
