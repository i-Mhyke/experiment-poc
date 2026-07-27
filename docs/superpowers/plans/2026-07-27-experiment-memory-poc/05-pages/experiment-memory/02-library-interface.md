# Task 31: Build the Experiment Memory library interface

**Outcome:** Users can scan, search, filter, and open experiments from the primary POC screen.

**Documentation:** [TanStack Router navigation](https://tanstack.com/router/latest/docs/framework/react/guide/navigation), [shadcn/ui table](https://ui.shadcn.com/docs/components/table), [shadcn/ui badge](https://ui.shadcn.com/docs/components/badge), [WAI-ARIA table pattern](https://www.w3.org/WAI/ARIA/apg/patterns/table/)

**Files:**

- Create `apps/web/src/features/experiment-memory/experiment-library.tsx`.
- Create `apps/web/src/features/experiment-memory/experiment-table.tsx`.
- Create `apps/web/src/features/experiment-memory/memory-filters.tsx`.
- Create `apps/web/src/features/experiment-memory/memory-empty-state.tsx`.
- Create `apps/web/src/features/experiment-memory/experiment-library.test.tsx`.

**Architecture and code structure:**

```txt
ExperimentLibrary
├── MemoryToolbar
│   ├── SearchInput
│   ├── StatusFilter
│   ├── ChannelFilter
│   ├── TacticFilter
│   └── ImportSourceButton
├── ExperimentTable
└── Pagination
```

Search and filters write typed URL search parameters. The route loader remains the source of truth, so refresh and browser back/forward preserve the current library view.

- [ ] Write failing interaction tests for search submit, filter changes, filter clearing, row navigation, pagination, loading, empty, and error states.
- [ ] Render columns for experiment, hypothesis, outcome, status, source count, confidence, and last update.
- [ ] Show confidence as a labelled percentage and status as text plus color; never rely on color alone.
- [ ] Debounce text input by 300 ms, reset `page` to 1 when a filter changes, and keep a visible “Clear filters” action.
- [ ] Make experiment titles real links to `/agencies/$agencyId/memory/$experimentId`.
- [ ] Keep the table usable at narrow widths with horizontal scrolling and a persistent first column.
- [ ] Run `pnpm --filter web test -- experiment-library`; expect all interactions to update the URL and accessible names to remain unique.
- [ ] Run `pnpm --filter web lint` and inspect desktop and mobile widths.
- [ ] Commit with `git commit -m "feat(web): add experiment memory library interface"`.
