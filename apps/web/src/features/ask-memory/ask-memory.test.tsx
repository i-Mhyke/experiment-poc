import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { AskMemory } from './ask-memory'

describe('AskMemory', () => {
  afterEach(() => cleanup())

  it('shows evidence gap for insufficient answers', () => {
    render(
      <AskMemory
        agencyId="11111111-1111-4111-8111-111111111111"
        question="Any pricing tests?"
        onQuestionChange={vi.fn()}
        state={{
          status: 'complete',
          runId: 'run-1',
          result: {
            status: 'insufficient_evidence',
            summary: 'Not enough evidence',
            findings: [],
            overallPattern: null,
            evidenceStrength: null,
            evidenceGaps: ['No pricing experiments imported'],
          },
        }}
        onSubmit={vi.fn()}
        onRetry={vi.fn()}
      />,
    )

    expect(screen.getByText('Not enough evidence')).toBeInTheDocument()
    expect(screen.getByText('No pricing experiments imported')).toBeInTheDocument()
  })

  it('fills example question without submitting', async () => {
    const onQuestionChange = vi.fn()
    render(
      <AskMemory
        agencyId="11111111-1111-4111-8111-111111111111"
        question=""
        onQuestionChange={onQuestionChange}
        state={{ status: 'idle' }}
        onSubmit={vi.fn()}
        onRetry={vi.fn()}
      />,
    )

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Which checkout experiments improved conversion rate?',
      }),
    )
    expect(onQuestionChange).toHaveBeenCalled()
  })
})
