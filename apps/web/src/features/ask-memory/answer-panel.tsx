import type { AskMemoryOutput } from '@experiment-memory/contracts'

export function EvidenceGap({ gaps }: { gaps: string[] }) {
  return (
    <section className="evidence-gap" aria-live="polite">
      <h3>Not enough evidence</h3>
      <ul>
        {gaps.map((gap) => (
          <li key={gap}>{gap}</li>
        ))}
      </ul>
    </section>
  )
}

export function CitationList({
  agencyId,
  findings,
}: {
  agencyId: string
  findings: AskMemoryOutput['findings']
}) {
  return (
    <ul className="citation-list">
      {findings.flatMap((finding) =>
        finding.experimentIds.map((experimentId) => (
          <li key={`${finding.summary}-${experimentId}`}>
            <a href={`/agencies/${agencyId}/memory/${experimentId}`}>
              {finding.summary}
            </a>
            <span className="citation-meta">
              {finding.evidenceType === 'inferred' ? 'Inferred' : finding.evidenceType}
            </span>
          </li>
        )),
      )}
    </ul>
  )
}

export function AnswerPanel({
  agencyId,
  result,
}: {
  agencyId: string
  result: AskMemoryOutput
}) {
  if (result.status === 'insufficient_evidence') {
    return <EvidenceGap gaps={result.evidenceGaps} />
  }

  return (
    <section className="answer-panel" aria-labelledby="answer-heading">
      <h2 id="answer-heading">Answer</h2>
      <p>{result.summary}</p>
      <ul>
        {result.findings.map((finding) => (
          <li key={finding.summary}>
            {finding.summary}
            {finding.evidenceType === 'inferred' ? ' (Inferred)' : ''}
          </li>
        ))}
      </ul>
      <CitationList agencyId={agencyId} findings={result.findings} />
    </section>
  )
}
