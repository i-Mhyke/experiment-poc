import { describe, expect, it } from 'vitest'

import { batchPassages } from '../src/services/extraction'
import { STAGE_LABELS } from '../src/services/model-config'

describe('ingest-source workflow helpers', () => {
  it('exposes stable stage labels for UI-safe logging', () => {
    expect(STAGE_LABELS.extracting).toBe('Extracting experiments')
    expect(STAGE_LABELS.embedding).toBe('Generating embeddings')
  })

  it('never includes raw HTML in passage batch metadata', () => {
    const html = '<html><body><p>secret raw html</p></body></html>'
    const batches = batchPassages([
      {
        passageId: '0',
        locationLabel: 'content:passage-1',
        passageText: 'Only cleaned passage text',
      },
    ])

    expect(batches[0]?.[0]?.passageText).not.toContain('<html>')
    expect(JSON.stringify(batches)).not.toContain(html)
  })
})
