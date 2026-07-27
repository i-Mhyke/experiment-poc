import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { CROPatterns } from './cro-patterns'

describe('CROPatterns', () => {
  it('shows descriptive note and repeated pattern counts as text', () => {
    render(
      <CROPatterns
        agencyId="11111111-1111-4111-8111-111111111111"
        data={{
          totals: { experiments: 3, sources: 2, published: 1 },
          tactics: [
            {
              key: 'urgency',
              label: 'Urgency banner',
              experimentCount: 2,
              positiveCount: 2,
              negativeCount: 0,
              experimentIds: ['a', 'b'],
            },
          ],
          channels: [],
          outcomes: [],
          relationships: [],
        }}
      />,
    )

    expect(
      screen.getByText('Descriptive counts from imported case studies, not causal conclusions.'),
    ).toBeInTheDocument()
    expect(screen.getByText('2 experiments · 2 positive · 0 negative')).toBeInTheDocument()
  })
})
