# Task 7: Generate migrations and enforce RLS

**Outcome:** Postgres rejects unscoped access and cross-agency writes at the database boundary.

**Documentation:** [Drizzle migrations](https://orm.drizzle.team/docs/drizzle-kit-generate), [PostgreSQL RLS](https://www.postgresql.org/docs/current/ddl-rowsecurity.html), [PostgreSQL `set_config`](https://www.postgresql.org/docs/current/functions-admin.html#FUNCTIONS-ADMIN-SET)

**Files:** Create generated schema migration plus `packages/database/migrations/0001_extensions.sql`, `0002_runtime_role.sql`, `0003_row_security.sql`, and `packages/database/tests/migrations.integration.test.ts`.

**Architecture and code structure:** Drizzle owns generated table DDL; numbered hand-written migrations own extensions, role grants, generated search columns, and RLS. Migrations run only through `MIGRATION_DATABASE_URL`.

- [ ] Write a migration integration test that connects with `TEST_DATABASE_URL`, applies migrations, switches to the runtime role, and proves an unscoped select returns no tenant rows.
- [ ] Generate the base migration with `pnpm --filter @experiment-memory/database db:generate`.
- [ ] In `0001_extensions.sql`, execute `CREATE EXTENSION IF NOT EXISTS vector;` and create generated full-text columns/indexes.
- [ ] In `0002_runtime_role.sql`, create `experiment_memory_runtime NOINHERIT NOBYPASSRLS`, grant schema usage and CRUD only on runtime tables, and revoke public access.
- [ ] In `0003_row_security.sql`, enable and force RLS on every tenant table and create one `FOR ALL` policy:

```sql
USING (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid)
WITH CHECK (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid)
```

- [ ] Grant the migration role membership only for test role switching; deployed runtime credentials use the runtime role directly.
- [ ] Run `pnpm --filter @experiment-memory/database test:integration -- migrations.integration.test.ts` against a disposable Neon branch; expect default deny and policy rejection for mismatched inserts.
- [ ] Commit generated SQL and tests with `git commit -m "feat: enforce agency row security"`.
