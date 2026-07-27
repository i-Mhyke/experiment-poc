import { useState } from 'react'

import type { EvidenceItem } from '../../server/experiment-evidence'
import { ProvenanceLink } from './provenance-link'

function EvidenceGroup({
  title,
  items,
}: {
  title: string
  items: EvidenceItem[]
}) {
  return (
    <section className="evidence-group">
      <h3>{title}</h3>
      {items.length === 0 ? <p>No {title.toLowerCase()} facts.</p> : null}
      <ul>
        {items.map((item) => (
          <EvidenceCard key={item.evidenceId} item={item} />
        ))}
      </ul>
    </section>
  )
}

function EvidenceCard({ item }: { item: EvidenceItem }) {
  const [expanded, setExpanded] = useState(false)
  const long = item.passageText.length > 500
  const visible = expanded || !long ? item.passageText : `${item.passageText.slice(0, 500)}…`

  return (
    <li className={`evidence-card fact-${item.factType}`}>
      <p className="fact-type">{item.factType}</p>
      <p>{visible}</p>
      {long ? (
        <button type="button" onClick={() => setExpanded((value) => !value)}>
          {expanded ? 'Collapse excerpt' : 'Expand excerpt'}
        </button>
      ) : null}
      <p className="evidence-meta">
        <ProvenanceLink
          url={item.sourceUrl}
          filename={item.sourceFilename}
          locator={item.locator}
        />
        {' · '}
        <span>{item.confidence} confidence</span>
      </p>
    </li>
  )
}

export function EvidencePanel({
  reported,
  derived,
  inferred,
}: {
  reported: EvidenceItem[]
  derived: EvidenceItem[]
  inferred: EvidenceItem[]
}) {
  return (
    <section className="evidence-panel" aria-label="Evidence">
      <EvidenceGroup title="Reported facts" items={reported} />
      <EvidenceGroup title="Derived facts" items={derived} />
      <EvidenceGroup title="Inferred facts" items={inferred} />
    </section>
  )
}
