import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('../features/agencies/agency-shell', () => ({
  AgencyCreateDialog: () => <button type="button">New agency</button>,
}))

vi.mock('../server/functions', () => ({
  listAgenciesFn: vi.fn(async () => []),
}))

import { Route as IndexRoute } from '../src/routes/index'

IndexRoute.useLoaderData = (() => []) as typeof IndexRoute.useLoaderData

describe('index route', () => {
  it('renders agency selection state instead of demo content', () => {
    const Component = IndexRoute.options.component!
    render(<Component />)

    expect(
      screen.getByRole('heading', { name: 'Experiment Memory' }),
    ).toBeTruthy()
    expect(screen.getByText('Select or create an agency')).toBeTruthy()
    expect(screen.queryByText(/tanstack/i)).toBeNull()
  })
})
