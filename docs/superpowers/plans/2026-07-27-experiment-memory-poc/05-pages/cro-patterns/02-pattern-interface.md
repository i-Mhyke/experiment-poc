# Task 41: Build the CRO Patterns interface

**Outcome:** Users can see repeated CRO patterns and open the experiments behind each count without a separate charting dependency.

**Documentation:** [shadcn/ui card](https://ui.shadcn.com/docs/components/card), [shadcn/ui progress](https://ui.shadcn.com/docs/components/progress), [WAI-ARIA progressbar role](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles/progressbar_role)

**Files:**

- Create `apps/web/src/features/cro-patterns/cro-patterns.tsx`.
- Create `apps/web/src/features/cro-patterns/pattern-summary.tsx`.
- Create `apps/web/src/features/cro-patterns/pattern-list.tsx`.
- Create `apps/web/src/features/cro-patterns/relationship-list.tsx`.
- Create `apps/web/src/features/cro-patterns/pattern-experiments.tsx`.
- Create `apps/web/src/features/cro-patterns/cro-patterns.test.tsx`.

**Architecture and code structure:**

```txt
CROPatterns
├── PatternSummary
├── PatternList kind="tactic"
├── PatternList kind="channel"
├── PatternList kind="outcome"
└── RelationshipList
```

Use horizontal proportional bars built with CSS. The visible label, exact count, and positive/negative split remain readable without the bar.

- [ ] Write failing tests for populated, singleton-only, and empty datasets; row expansion; experiment links; and zero-positive outcomes.
- [ ] Show summary cards for experiment, source, and published counts.
- [ ] Scale bars against the largest count within each section and expose the exact value through text.
- [ ] Expand a row to list linked experiments; link each item under the active agency route.
- [ ] State that patterns are descriptive counts from imported case studies, not causal conclusions.
- [ ] Use “No repeated patterns yet” when fewer than two experiments share a normalized label.
- [ ] Run `pnpm --filter web test -- cro-patterns`; expect all counts to be visible as text.
- [ ] Inspect narrow and desktop layouts and verify row expansion with keyboard input.
- [ ] Commit with `git commit -m "feat(web): present cro pattern summaries"`.
