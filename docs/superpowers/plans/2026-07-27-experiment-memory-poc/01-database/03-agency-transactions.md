# Task 8: Add agency-scoped transactions

**Outcome:** There is one supported entry point for tenant database work.

**Documentation:** [Neon HTTP transactions](https://neon.com/docs/serverless/serverless-driver#issue-multiple-queries-with-the-transaction-function), [Drizzle Neon HTTP](https://orm.drizzle.team/docs/connect-neon)

**Files:** Create `packages/database/src/client.ts`, `src/tenancy/with-agency-transaction.ts`, `tests/agency-transactions.integration.test.ts`, and `tests/import-boundaries.test.ts`.

**Architecture and code structure:**

```ts
createDatabase(connectionString: string): Database
withAgencyTransaction<T>(db: Database, agencyId: AgencyId, fn: (tx: AgencyTx) => Promise<T>): Promise<T>
```

- [ ] Write tests proving the callback sees only the selected agency, a thrown callback rolls back, and an invalid agency ID is rejected before SQL.
- [ ] Create Neon HTTP client per request boundary; do not retain Pool or WebSocket sessions across Worker requests.
- [ ] Start a Drizzle transaction and make its first statement `select set_config('app.agency_id', ${agencyId}, true)`.
- [ ] Brand the callback transaction as `AgencyTx` and keep the unscoped client module-private.
- [ ] Require repositories to accept `AgencyTx`; add an ESLint/import-boundary test that prevents direct client imports outside tenancy tests.
- [ ] Run `pnpm --filter @experiment-memory/database test:integration -- agency-transactions.integration.test.ts`, `pnpm --filter @experiment-memory/database test -- import-boundaries.test.ts`, and `pnpm --filter @experiment-memory/database typecheck`; expect PASS.
- [ ] Commit `git commit -m "feat: add agency-scoped database transactions"`.
