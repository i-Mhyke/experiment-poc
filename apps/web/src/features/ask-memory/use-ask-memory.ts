import { useFlueClient, useFlueWorkflow } from '@flue/react'
import { useCallback, useEffect, useRef, useState } from 'react'

import type { AskMemoryOutput } from '@experiment-memory/contracts'

export type AskMemoryState =
  | { status: 'idle' }
  | { status: 'running'; runId: string; stage: string }
  | { status: 'complete'; runId: string; result: AskMemoryOutput }
  | { status: 'error'; runId?: string; message: string }

export function useAskMemory(agencyId: string) {
  const client = useFlueClient()
  const [state, setState] = useState<AskMemoryState>({ status: 'idle' })
  const [runId, setRunId] = useState<string | undefined>()
  const lastQuestion = useRef<string>('')
  const activeRun = useRef<string | undefined>(undefined)
  const run = useFlueWorkflow(runId ? { runId } : {})

  useEffect(() => {
    setState({ status: 'idle' })
    setRunId(undefined)
    activeRun.current = undefined
  }, [agencyId])

  useEffect(() => {
    if (!runId || activeRun.current !== runId) {
      return
    }

    if (run.status === 'running' || run.status === 'connecting') {
      const latest = run.logs[run.logs.length - 1]
      setState({
        status: 'running',
        runId,
        stage: latest?.message ?? 'Analyzing evidence',
      })
    }

    if (run.status === 'completed' && run.result) {
      setState({
        status: 'complete',
        runId,
        result: run.result as AskMemoryOutput,
      })
    }

    if (run.status === 'errored') {
      setState({
        status: 'error',
        runId,
        message: 'Could not complete the memory answer. Try again.',
      })
    }
  }, [run.logs, run.result, run.status, runId])

  const ask = useCallback(
    async (question: string) => {
      const trimmed = question.trim()
      if (!trimmed || trimmed.length > 1000 || state.status === 'running') {
        return
      }

      lastQuestion.current = trimmed
      const invocation = await client.workflows.invoke('ask-memory', {
        input: { agencyId, question: trimmed },
      })
      activeRun.current = invocation.runId
      setRunId(invocation.runId)
      setState({ status: 'running', runId: invocation.runId, stage: 'Queued' })
    },
    [agencyId, client, state.status],
  )

  const retry = useCallback(async () => {
    if (!lastQuestion.current) {
      return
    }
    await ask(lastQuestion.current)
  }, [ask])

  return { state, ask, retry }
}
