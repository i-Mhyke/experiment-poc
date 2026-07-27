import { statusLabel } from '../../lib/format'
import type { ExperimentDetailData } from '../../server/experiment-detail'

export function ExperimentSummary({ data }: { data: ExperimentDetailData }) {
  const { experiment, taxonomy } = data

  return (
    <section className="summary-card">
      <p className="eyebrow">{experiment.clientName}</p>
      <h2>{experiment.title}</h2>
      <p>{experiment.hypothesis ?? 'No hypothesis recorded.'}</p>
      <dl className="summary-grid">
        <div>
          <dt>Status</dt>
          <dd>{statusLabel(experiment.status)}</dd>
        </div>
        <div>
          <dt>Confidence</dt>
          <dd>{experiment.confidenceLabel}</dd>
        </div>
        <div>
          <dt>Completeness</dt>
          <dd>{experiment.completenessScore}/7</dd>
        </div>
      </dl>
      {taxonomy.length > 0 ? (
        <ul className="tag-list">
          {taxonomy.map((item) => (
            <li key={`${item.type}-${item.label}`}>
              {item.type}: {item.label}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
