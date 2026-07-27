# Task 6: Define the Drizzle schema

**Outcome:** The complete agency-scoped relational model is represented in TypeScript.

**Documentation:** [Drizzle PostgreSQL column types](https://orm.drizzle.team/docs/column-types/pg), [Drizzle indexes and constraints](https://orm.drizzle.team/docs/indexes-constraints), [Drizzle relations](https://orm.drizzle.team/docs/relations-v2)

**Files:** Create `packages/database/package.json`, `drizzle.config.ts`, `src/schema/{agencies,sources,experiments,graph,queries,index}.ts`, `src/index.ts`, and `tests/schema.test.ts`.

**Consumes:** All ID and enum contracts.

**Architecture and code structure:** Split tables by domain, re-export schema from `src/schema/index.ts`, and export types plus repositories from `src/index.ts`. SQL names use snake case and TypeScript keys use camel case.

- [ ] Write schema tests that inspect Drizzle metadata and assert every tenant table has `agencyId`, a composite unique `(agencyId,id)`, and no nullable agency column.
- [ ] Add `drizzle-orm`, `@neondatabase/serverless`, contracts, `drizzle-kit`, TypeScript, and Vitest.
- [ ] Define `agencies`; then define clients, sources, passages, experiments, concepts, metric observations, learnings, evidence, ingestion runs, memory queries, candidates, and citations.
- [ ] Use `uuid().defaultRandom().primaryKey()`, timezone timestamps, JSONB only for fixed completeness flags and safe provider metadata, generated `tsvector` columns through migrations, and `vector({dimensions:1536})`.
- [ ] Define all composite tenant foreign keys with `foreignKey({columns:[table.agencyId, table.parentId], foreignColumns:[parent.agencyId,parent.id]})`.
- [ ] Use `ON DELETE CASCADE` from agency to every tenant row; source to passages, experiments, and ingestion runs; experiment to its concept links, metrics, learning links, evidence, candidates, and citations; and query to its candidates and citations. Use `ON DELETE RESTRICT` from experiments to clients and from metric/concept/learning links to shared concept or learning records.
- [ ] Add unique constraints for agency-scoped canonical names and relationship identities.
- [ ] Add composite B-tree indexes for every `(agency_id, foreign_key_id)` pair and route queries `(agency_id, status, updated_at)`. Use `vector(1536)` for vectors and add checks for completeness score `0..7`, non-negative ranks/counts, and legal enum values.
- [ ] Give each persisted table `created_at`; give mutable root records `updated_at`. Use `timestamptz` and application-supplied UTC timestamps.
- [ ] Export schema objects from one index; do not export a database client.
- [ ] Run `pnpm --filter @experiment-memory/database test -- schema.test.ts` and `pnpm --filter @experiment-memory/database typecheck`; expect PASS.
- [ ] Commit `git commit -m "feat: define agency-scoped database schema"`.
