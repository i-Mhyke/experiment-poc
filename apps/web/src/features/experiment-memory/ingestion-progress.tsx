const STAGES = [
  'queued',
  'fetching',
  'cleaning',
  'extracting',
  'embedding',
  'persisting',
  'complete',
] as const

export type IngestionStage = (typeof STAGES)[number]

export function IngestionProgress({ stage }: { stage: IngestionStage }) {
  const index = STAGES.indexOf(stage)

  return (
    <ol className="ingestion-progress" aria-label="Ingestion progress">
      {STAGES.map((item, itemIndex) => (
        <li key={item} className={itemIndex <= index ? 'is-active' : undefined}>
          <span className="stage-label">{item}</span>
        </li>
      ))}
    </ol>
  )
}

export function mapLogToStage(message: string): IngestionStage {
  const normalized = message.toLowerCase()
  if (normalized.includes('fetch')) return 'fetching'
  if (normalized.includes('clean')) return 'cleaning'
  if (normalized.includes('extract')) return 'extracting'
  if (normalized.includes('embed')) return 'embedding'
  if (normalized.includes('persist') || normalized.includes('saving')) return 'persisting'
  if (normalized.includes('complete') || normalized.includes('ready')) return 'complete'
  return 'queued'
}
