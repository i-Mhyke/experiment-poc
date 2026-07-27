import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
  useNavigate: () => vi.fn(),
  useLocation: () => ({ pathname: '/agencies/111/memory' }),
}))

vi.mock('../../server/functions', () => ({
  createAgencyFn: vi.fn(),
}))

import { AgencyShell } from './agency-shell'

const AGENCY_ID = '11111111-1111-4111-8111-111111111111'

describe('AgencyShell', () => {
  it('renders agency navigation and child content', () => {
    render(
      <AgencyShell
        agency={{ id: AGENCY_ID, name: 'Alpha', slug: 'alpha' }}
        agencies={[{ id: AGENCY_ID, name: 'Alpha', slug: 'alpha' }]}
      >
        <p>Child content</p>
      </AgencyShell>,
    )

    expect(screen.getByRole('heading', { name: 'Alpha' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Memory' })).toBeInTheDocument()
    expect(screen.getByText('Child content')).toBeInTheDocument()
  })
})
