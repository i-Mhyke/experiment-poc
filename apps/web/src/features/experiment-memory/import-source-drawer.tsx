import { useFlueClient, useFlueWorkflow } from '@flue/react'
import { useEffect, useRef, useState } from 'react'

import { persistSourceFn } from '../../server/functions'
import { ImportSourceForm } from './import-source-form'
import { IngestionProgress, mapLogToStage, type IngestionStage } from './ingestion-progress'

export function ImportSourceDrawer({
  agencyId,
  open,
  onOpenChange,
  onComplete,
}: {
  agencyId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onComplete: (experimentIds: string[]) => void
}) {
  const client = useFlueClient()
  const [runId, setRunId] = useState<string | undefined>()
  const [sourceId, setSourceId] = useState<string | null>(null)
  const [stage, setStage] = useState<IngestionStage>('queued')
  const [error, setError] = useState<string | null>(null)
  const [locked, setLocked] = useState(false)
  const run = useFlueWorkflow(runId ? { runId } : {})
  const completedRef = useRef(false)

  useEffect(() => {
    if (!run.logs.length) return
    const latest = run.logs[run.logs.length - 1]
    if (latest?.message) {
      setStage(mapLogToStage(latest.message))
    }
  }, [run.logs])

  useEffect(() => {
    if (completedRef.current || run.status !== 'completed' || !run.result) {
      return
    }
    completedRef.current = true
    setStage('complete')
    const result = run.result as {
      experimentCount?: number
      experimentIds?: string[]
    }
    const experimentIds = result.experimentIds ?? []
    if (result.experimentCount === 1 && experimentIds.length === 1) {
      onComplete([experimentIds[0]!])
      onOpenChange(false)
      return
    }
    onComplete([])
    onOpenChange(false)
  }, [onComplete, onOpenChange, run.result, run.status, sourceId])

  useEffect(() => {
    if (run.status === 'errored') {
      setError('Ingestion failed. Retry to continue with the stored source.')
    }
  }, [run.status])

  async function startWorkflow(existingSourceId: string) {
    const invocation = await client.workflows.invoke('ingest-source', {
      input: { agencyId, sourceId: existingSourceId },
    })
    setRunId(invocation.runId)
    setLocked(true)
    setStage('queued')
    setError(null)
    completedRef.current = false
  }

  async function handleSubmit(
    input: { mode: 'html'; file: File } | { mode: 'url'; url: string },
  ) {
    try {
      const persisted =
        input.mode === 'html'
          ? await persistSourceFn({
              data: {
                agencyId,
                kind: 'html_upload',
                fileName: input.file.name,
                html: await input.file.text(),
              },
            })
          : await persistSourceFn({
              data: {
                agencyId,
                kind: 'url',
                url: input.url,
              },
            })

      setSourceId(persisted.sourceId)
      await startWorkflow(persisted.sourceId)
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : 'Could not save source',
      )
    }
  }

  if (!open) {
    return null
  }

  return (
    <div className="drawer-backdrop" role="presentation" onClick={() => onOpenChange(false)}>
      <aside
        className="drawer-panel"
        role="dialog"
        aria-labelledby="import-source-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="drawer-header">
          <h2 id="import-source-title">Import source</h2>
          <button type="button" className="button-secondary" onClick={() => onOpenChange(false)}>
            Close
          </button>
        </header>
        <ImportSourceForm disabled={locked} onSubmit={handleSubmit} />
        {locked ? <IngestionProgress stage={stage} /> : null}
        {error ? (
          <div className="drawer-error">
            <p className="form-error">{error}</p>
            {sourceId ? (
              <button type="button" onClick={() => void startWorkflow(sourceId)}>
                Retry ingestion
              </button>
            ) : null}
          </div>
        ) : null}
      </aside>
    </div>
  )
}
