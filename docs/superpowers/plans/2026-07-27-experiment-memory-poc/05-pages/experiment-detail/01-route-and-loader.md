# Task 34: Implement the Experiment Detail route and loader

**Outcome:** `/agencies/$agencyId/memory/$experimentId` loads one experiment, its structured facts, and source metadata under the active agency.

**Documentation:** [TanStack Router path parameters](https://tanstack.com/router/latest/docs/framework/react/guide/path-params), [TanStack Start data loading](https://tanstack.com/start/latest/docs/framework/react/guide/data-loading), [Valibot UUID](https://valibot.dev/api/uuid/)

**Files:**

- Create `apps/web/src/routes/agencies.$agencyId.memory.$experimentId.tsx`.
- Create `apps/web/src/server/experiment-detail.ts`.
- Create `apps/web/src/server/experiment-detail.test.ts`.

**Architecture and code structure:**

```ts
export type ExperimentDetailData = {
  experiment: ExperimentRecord;
  variants: VariantRecord[];
  outcomes: OutcomeRecord[];
  metrics: MetricRecord[];
  taxonomy: TaxonomyAssignment[];
  sources: Array<{ sourceId: string; title: string; url: string | null }>;
};

export const loadExperimentDetail: (
  agencyId: string,
  experimentId: string,
) => Promise<ExperimentDetailData | null>;
```

The repository lookup uses both identifiers inside `withAgencyTransaction`. A valid experiment UUID belonging to another agency must produce the same not-found response as a missing UUID.

- [ ] Write failing tests for a complete experiment, missing optional facts, malformed ID, missing ID, and another agency's ID.
- [ ] Validate the path parameter before opening a database transaction.
- [ ] Fetch the experiment and child records with composite `(agency_id, experiment_id)` conditions.
- [ ] Return normalized view data only; omit embeddings, raw HTML, model prompts, and private run logs.
- [ ] Add pending, not-found, and error components to the route.
- [ ] Run `pnpm --filter web test -- experiment-detail` and `pnpm --filter web typecheck`; expect PASS.
- [ ] Confirm a cross-agency experiment URL returns 404 and contains no experiment title in its response body.
- [ ] Commit with `git commit -m "feat(web): load experiment detail"`.

