import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@flue/react', () => ({
  useFlueClient: () => ({
    workflows: { invoke: vi.fn() },
  }),
  useFlueWorkflow: () => ({ status: 'idle', logs: [], result: null }),
}))

vi.mock('../../server/functions', () => ({
  persistSourceFn: vi.fn(),
}))

import { ImportSourceForm } from './import-source-form'

describe('ImportSourceForm', () => {
  afterEach(() => cleanup())

  it('defaults to html mode', () => {
    render(<ImportSourceForm onSubmit={vi.fn()} />)
    expect(screen.getByRole('tab', { name: 'HTML file' })).toHaveAttribute('aria-selected', 'true')
  })

  it('rejects invalid extension', async () => {
    const onSubmit = vi.fn()
    const { container } = render(<ImportSourceForm onSubmit={onSubmit} />)

    const file = new File(['<p>hi</p>'], 'notes.txt', { type: 'text/plain' })
    const input = container.querySelector('input[type="file"]')
    if (!(input instanceof HTMLInputElement)) {
      throw new Error('file input not found')
    }
    fireEvent.change(input, { target: { files: [file] } })
    await userEvent.click(screen.getByRole('button', { name: 'Start import' }))

    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByText('Only .html files are supported.')).toBeInTheDocument()
  })
})
