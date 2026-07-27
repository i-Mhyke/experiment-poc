import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Route as IndexRoute } from '../src/routes/index'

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
