# Task 9: Implement application repositories

**Outcome:** Sources, experiments, agencies, runs, and queries have small typed persistence APIs.

**Documentation:** [Drizzle select](https://orm.drizzle.team/docs/select), [Drizzle insert](https://orm.drizzle.team/docs/insert), [Drizzle transactions](https://orm.drizzle.team/docs/transactions)

**Files:** Create `packages/database/src/repositories/{agencies,sources,experiments,ingestion-runs}.ts` and `packages/database/tests/repositories.integration.test.ts`.

**Architecture and code structure:** Each repository module exports named functions that accept `AgencyTx` first, except `createAgency` and `listAgencies`. Public functions are `createSource`, `getSource`, `updateSourceStatus`, `replaceSourcePassages`, `saveExperimentBatch`, `listExperiments`, `getExperimentDetail`, `startIngestionRun`, and `finishIngestionRun`.

- [ ] Write repository contract tests with two agencies and identical client/concept names.
- [ ] Make agency list/create the only unscoped repository; all other functions take `AgencyTx`.
- [ ] `createSource` stores uploaded HTML immediately, computes SHA-256 content hash, and returns `{sourceId,status:'received'}`.
- [ ] `replaceSourcePassages` deletes/reinserts only passages for the scoped source inside one transaction and preserves stable ordinals.
- [ ] `saveExperimentBatch` upserts client/concepts, inserts metric observations, learnings, and evidence, and relies on composite foreign keys for integrity.
- [ ] `listExperiments` validates pagination and uses allowlisted sortable columns.
- [ ] `getExperimentDetail` returns one assembled view model with evidence and relationship reasons; return `null` for an ID outside scope.
- [ ] Run `pnpm --filter @experiment-memory/database test:integration -- repositories.integration.test.ts` and `pnpm --filter @experiment-memory/database typecheck`; expect PASS.
- [ ] Commit `git commit -m "feat: add memory repositories"`.
