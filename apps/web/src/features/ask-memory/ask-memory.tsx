import { EXAMPLE_QUESTIONS } from './ask-memory.schema'
import type { AskMemoryState } from './use-ask-memory'
import { AnswerPanel } from './answer-panel'

export function QuestionForm({
  question,
  disabled,
  onQuestionChange,
  onSubmit,
}: {
  question: string
  disabled?: boolean
  onQuestionChange: (value: string) => void
  onSubmit: () => void
}) {
  return (
    <form
      className="question-form"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      <label>
        Question
        <textarea
          value={question}
          maxLength={1000}
          disabled={disabled}
          onChange={(event) => onQuestionChange(event.target.value)}
          rows={4}
        />
      </label>
      <div className="example-questions">
        {EXAMPLE_QUESTIONS.map((example) => (
          <button
            key={example}
            type="button"
            disabled={disabled}
            onClick={() => onQuestionChange(example)}
          >
            {example}
          </button>
        ))}
      </div>
      <button type="submit" disabled={disabled || !question.trim()}>
        Ask memory
      </button>
    </form>
  )
}

export function AskMemory({
  agencyId,
  question,
  onQuestionChange,
  state,
  onSubmit,
  onRetry,
}: {
  agencyId: string
  question: string
  onQuestionChange: (value: string) => void
  state: AskMemoryState
  onSubmit: () => void
  onRetry: () => void
}) {
  return (
    <section className="ask-memory">
      <header className="section-header">
        <h2>Ask memory</h2>
        <p className="lede">Grounded answers from imported case studies in this agency.</p>
      </header>
      <QuestionForm
        question={question}
        disabled={state.status === 'running'}
        onQuestionChange={onQuestionChange}
        onSubmit={onSubmit}
      />
      {state.status === 'running' ? (
        <p role="status" aria-live="polite">
          {state.stage}
        </p>
      ) : null}
      {state.status === 'error' ? (
        <div className="error-panel">
          <p>{state.message}</p>
          <button type="button" onClick={onRetry}>
            Retry
          </button>
        </div>
      ) : null}
      {state.status === 'complete' ? (
        <AnswerPanel agencyId={agencyId} result={state.result} />
      ) : null}
    </section>
  )
}
