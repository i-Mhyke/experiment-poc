# Task 30: Implement the Experiment Memory route and loader

**Outcome:** `/agencies/$agencyId/memory` loads an agency-filtered, paginated experiment library with stable URL search parameters.

**Documentation:** [TanStack Router search parameters](https://tanstack.com/router/latest/docs/framework/react/guide/search-params), [TanStack Start server functions](https://tanstack.com/start/latest/docs/framework/react/guide/server-functions), [Valibot object schema](https://valibot.dev/api/object/)

**Files:**

- Create `apps/web/src/routes/agencies.$agencyId.memory.tsx`.
- Create `apps/web/src/features/experiment-memory/memory-search.schema.ts`.
- Create `apps/web/src/server/experiments.ts`.
- Create `apps/web/src/server/experiments.test.ts`.

**Consumes:** `ExperimentRepository.list`, the validated parent agency, and `MemorySearchSchema`.

**Architecture and code structure:**

```ts
export type MemorySearch = {
  q?: string;
  status?: "draft" | "published" | "needs_review";
  channel?: string;
  tactic?: string;
  page: number;
  pageSize: 25;
};

export type ExperimentListItem = {
  id: string;
  title: string;
  hypothesis: string | null;
  outcomeSummary: string | null;
  status: string;
  sourceCount: number;
  confidence: number;
  updatedAt: string;
};
```

`listExperiments` accepts `{ agencyId, search }`, opens `withAgencyTransaction(agencyId, callback)`, and applies every filter inside that transaction. The database query returns items and total count from the same filter set.

- [ ] Write failing tests for defaults, invalid pages, trimmed query text, each filter, combined filters, empty results, pagination, and cross-agency exclusion.
- [ ] Define the search schema with `page >= 1`, fixed `pageSize = 25`, optional trimmed `q`, and enum validation for status.
- [ ] Implement the server function without accepting `agencyId` in a request body; obtain it from the route loader context.
- [ ] Select list fields only. Do not return raw HTML, passages, embeddings, or full evidence bodies.
- [ ] Set route pending and error components; errors expose a retry action and no database details.
- [ ] Run `pnpm --filter web test -- experiments` and `pnpm --filter web typecheck`; expect PASS.
- [ ] Compare the returned count with a direct agency-scoped repository query for the seed fixture.
- [ ] Commit with `git commit -m "feat(web): load agency experiment memory"`.
