import type { ExperimentDetailData } from '../../server/experiment-detail'
import type { EvidenceItem, RelatedExperimentItem } from '../../server/experiment-evidence'
import { EvidencePanel } from './evidence-panel'
import { ExperimentSummary } from './experiment-summary'
import { RelatedExperiments } from './related-experiments'

export function ExperimentDetailView({
  agencyId,
  detail,
  evidence,
}: {
  agencyId: string
  detail: ExperimentDetailData
  evidence: {
    reported: EvidenceItem[]
    derived: EvidenceItem[]
    inferred: EvidenceItem[]
    related: RelatedExperimentItem[]
  }
}) {
  return (
    <article className="experiment-detail">
      <ExperimentSummary data={detail} />
      <section className="structured-facts">
        <h3>Structured facts</h3>
        <div className="fact-columns">
          <div>
            <h4>Intervention</h4>
            <p>{detail.experiment.intervention ?? '—'}</p>
          </div>
          <div>
            <h4>Reported result</h4>
            <p>{detail.experiment.reportedResult ?? '—'}</p>
          </div>
        </div>
        {detail.metrics.length > 0 ? (
          <ul>
            {detail.metrics.map((metric) => (
              <li key={metric.name}>
                {metric.name}: {metric.baselineValue ?? '—'} → {metric.resultValue ?? '—'} (
                {metric.direction})
              </li>
            ))}
          </ul>
        ) : null}
      </section>
      <EvidencePanel
        reported={evidence.reported}
        derived={evidence.derived}
        inferred={evidence.inferred}
      />
      <RelatedExperiments agencyId={agencyId} items={evidence.related} />
    </article>
  )
}
