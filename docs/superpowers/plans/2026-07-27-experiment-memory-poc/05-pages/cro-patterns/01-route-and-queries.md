# Task 40: Implement the CRO Patterns route and queries

**Outcome:** `/agencies/$agencyId/patterns` returns repeated tactics, outcomes, channels, and graph relationships computed only from that agency's experiments.

**Documentation:** [TanStack Start server functions](https://tanstack.com/start/latest/docs/framework/react/guide/server-functions), [PostgreSQL aggregate functions](https://www.postgresql.org/docs/current/functions-aggregate.html), [PostgreSQL window functions](https://www.postgresql.org/docs/current/tutorial-window.html)

**Files:**

- Create `apps/web/src/routes/agencies.$agencyId.patterns.tsx`.
- Create `apps/web/src/server/patterns.ts`.
- Create `packages/database/src/repositories/patterns.ts`.
- Create `apps/web/src/server/patterns.test.ts`.

**Architecture and code structure:**

```ts
export type PatternsData = {
  totals: { experiments: number; sources: number; published: number };
  tactics: PatternRow[];
  channels: PatternRow[];
  outcomes: OutcomePatternRow[];
  relationships: RelationshipPattern[];
};

type PatternRow = {
  key: string;
  label: string;
  experimentCount: number;
  positiveCount: number;
  negativeCount: number;
  experimentIds: string[];
};
```

The query groups normalized taxonomy assignments and outcomes; it does not ask a model to invent aggregate patterns. Every query executes through `withAgencyTransaction`.

- [ ] Write failing tests for counts, tactic grouping, channel grouping, outcome direction, relationship grouping, empty agency, and a Beta decoy with identical taxonomy.
- [ ] Count distinct experiment IDs rather than joined rows.
- [ ] Require at least two experiments before labelling a row as a repeated pattern; keep singletons out of the repeated-pattern section.
- [ ] Limit each category to ten rows ordered by experiment count, then stable label order.
- [ ] Return experiment IDs for drill-down links and no raw passage bodies.
- [ ] Add pending, empty, and error components to the route.
- [ ] Run `pnpm --filter web test -- patterns`; expect the Beta decoy not to change Alpha counts.
- [ ] Compare fixture totals with direct SQL counts in the same agency transaction.
- [ ] Commit with `git commit -m "feat(web): query agency cro patterns"`.

