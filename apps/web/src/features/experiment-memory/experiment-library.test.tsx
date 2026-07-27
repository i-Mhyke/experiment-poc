import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => vi.fn(),
}))

vi.mock('./import-source-drawer', () => ({
  ImportSourceDrawer: () => null,
}))

import { ExperimentLibrary } from './experiment-library'

describe('ExperimentLibrary', () => {
  afterEach(() => cleanup())

  it('updates search via filter clear', async () => {
    const onSearchChange = vi.fn()

    render(
      <ExperimentLibrary
        agencyId="11111111-1111-4111-8111-111111111111"
        search={{ page: 1, pageSize: 25, q: 'checkout', status: 'ready' }}
        data={{ items: [], total: 0, page: 1, pageSize: 25 }}
        onSearchChange={onSearchChange}
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(onSearchChange).toHaveBeenCalledWith({ page: 1, pageSize: 25 })
  })

  it('renders empty state', () => {
    render(
      <ExperimentLibrary
        agencyId="11111111-1111-4111-8111-111111111111"
        search={{ page: 1, pageSize: 25 }}
        data={{ items: [], total: 0, page: 1, pageSize: 25 }}
        onSearchChange={vi.fn()}
      />,
    )

    expect(screen.getByText('No experiments yet')).toBeInTheDocument()
  })
})
