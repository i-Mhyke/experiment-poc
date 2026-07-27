# Task 35: Build evidence, provenance, and related-experiment views

**Outcome:** The detail screen explains what was extracted, where each fact came from, and which experiments are related.

**Documentation:** [shadcn/ui tabs](https://ui.shadcn.com/docs/components/tabs), [shadcn/ui card](https://ui.shadcn.com/docs/components/card), [WAI-ARIA tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)

**Files:**

- Create `apps/web/src/features/experiment-detail/experiment-detail.tsx`.
- Create `apps/web/src/features/experiment-detail/experiment-summary.tsx`.
- Create `apps/web/src/features/experiment-detail/evidence-panel.tsx`.
- Create `apps/web/src/features/experiment-detail/provenance-link.tsx`.
- Create `apps/web/src/features/experiment-detail/related-experiments.tsx`.
- Create `apps/web/src/server/experiment-evidence.ts`.
- Create `apps/web/src/features/experiment-detail/experiment-detail.test.tsx`.

**Architecture and code structure:**

```txt
ExperimentDetail
├── ExperimentSummary
├── StructuredFacts
├── EvidencePanel
│   ├── ReportedFacts
│   ├── DerivedFacts
│   └── InferredFacts
└── RelatedExperiments
```

Each evidence item contains `evidenceId`, `passageId`, source label, excerpt, fact type, confidence, and locator. Related experiments come from graph edges within the same agency and include the edge reason.

- [ ] Write failing tests for all three fact types, missing evidence, source links, related links, confidence labels, and another agency's evidence ID.
- [ ] Render reported, derived, and inferred facts in separate labelled groups. Never merge inferred statements into reported copy.
- [ ] Add an accessible provenance link that opens the live source in a new tab when a URL exists and otherwise shows the stored filename and passage locator.
- [ ] Truncate excerpts visually after 500 characters but keep an expand control for the full stored passage text.
- [ ] Query related experiments through the graph repository with a limit of six and exclude the current experiment.
- [ ] Show the relation type and shared taxonomy labels beside each related experiment.
- [ ] Run `pnpm --filter web test -- experiment-detail`; expect every fact to expose its type and evidence locator.
- [ ] Inspect keyboard navigation across tabs, expand controls, source links, and related experiment links.
- [ ] Commit with `git commit -m "feat(web): present experiment evidence and relations"`.
