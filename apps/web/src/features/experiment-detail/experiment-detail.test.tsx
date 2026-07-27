import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { EvidencePanel } from './evidence-panel'

describe('EvidencePanel', () => {
  it('labels reported, derived, and inferred groups separately', () => {
    render(
      <EvidencePanel
        reported={[
          {
            evidenceId: '1',
            passageId: 'p1',
            sourceLabel: 'Source',
            sourceUrl: null,
            sourceFilename: 'case.html',
            excerpt: 'Reported excerpt',
            passageText: 'Reported excerpt',
            factType: 'reported',
            confidence: 'high',
            locator: 'p1',
            claimField: 'result',
          },
        ]}
        derived={[]}
        inferred={[]}
      />,
    )

    expect(screen.getByRole('heading', { name: 'Reported facts' })).toBeInTheDocument()
    expect(screen.getByText('reported')).toBeInTheDocument()
  })
})
