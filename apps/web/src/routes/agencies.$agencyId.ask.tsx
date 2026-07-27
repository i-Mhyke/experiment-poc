import * as v from 'valibot'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { AskMemory } from '../features/ask-memory/ask-memory'
import { AskMemorySearchSchema } from '../features/ask-memory/ask-memory.schema'
import { useAskMemory } from '../features/ask-memory/use-ask-memory'

export const Route = createFileRoute('/agencies/$agencyId/ask')({
  validateSearch: (search) => {
    const parsed = v.safeParse(AskMemorySearchSchema, search)
    return parsed.success ? parsed.output : {}
  },
  component: AskPage,
})

function AskPage() {
  const { agencyId } = Route.useParams()
  const search = Route.useSearch()
  const navigate = useNavigate()
  const [question, setQuestion] = useState(search.q ?? '')
  const { state, ask, retry } = useAskMemory(agencyId)

  useEffect(() => {
    setQuestion(search.q ?? '')
  }, [search.q])

  return (
    <AskMemory
      agencyId={agencyId}
      question={question}
      onQuestionChange={setQuestion}
      state={state}
      onSubmit={() => {
        void navigate({
          to: '/agencies/$agencyId/ask',
          params: { agencyId },
          search: { q: question.trim() || undefined },
        })
        void ask(question)
      }}
      onRetry={() => void retry()}
    />
  )
}
