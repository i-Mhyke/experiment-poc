# Task 11: Complete the database isolation suite

**Outcome:** A single command proves schema, RLS, graph, and retrieval isolation.

**Documentation:** [Vitest setup files](https://vitest.dev/config/setupfiles), [Neon branching](https://neon.com/docs/introduction/branching)

**Files:** Create `packages/database/vitest.integration.config.ts`, `tests/helpers/database.ts`, `tests/{rls,foreign-keys,retrieval,graph}.integration.test.ts`.

**Architecture and code structure:** `tests/helpers/database.ts` provisions and cleans exact agency fixtures; each integration file owns one boundary: RLS, composite keys, retrieval, or graph. The suite command is `pnpm --filter @experiment-memory/database test:integration`.

- [ ] Build a helper that refuses to run unless `TEST_DATABASE_URL` contains a non-production database name and applies migrations once.
- [ ] Add fixtures for Agency A and Agency B with the same client, problem, metric, passage text, and nearby vectors.
- [ ] Assert unscoped reads return zero, scoped reads return one agency, cross-agency inserts fail RLS, and cross-agency relationships fail composite foreign keys.
- [ ] Assert vector, full-text, graph expansion, related experiments, and patterns never return the other agency.
- [ ] Assert a transaction-local setting does not survive the next transaction.
- [ ] Run `TEST_DATABASE_URL=postgresql://user:password@host/database?sslmode=require pnpm --filter @experiment-memory/database test:integration`; expect all tests PASS.
- [ ] Run `pnpm --filter @experiment-memory/database check`; expect PASS.
- [ ] Commit `git commit -m "test: verify database agency isolation"`.
