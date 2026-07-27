# Task 22: Add end-to-end workflow fixtures

**Outcome:** Flue workflows are proven without network or paid model calls.

**Documentation:** [Flue evals](https://flueframework.com/docs/guide/evals/), [Vitest fixtures](https://vitest.dev/guide/test-context)

**Files:** Create `apps/agent/tests/fixtures/{model,embeddings,url}.ts`, `tests/ingest-source.integration.test.ts`, and `tests/reembed-source.integration.test.ts`.

**Architecture and code structure:** Fixture factories inject model, embedding, and URL adapters into the real workflow constructors. Integration tests exercise stage order and persistence without external requests.

- [ ] Build fixtures that record prompts and return schema-valid or intentionally invalid responses.
- [ ] Cover each stable failure category used by ingestion and assert terminal output fields, run status, stored source status, and audit metadata.
- [ ] Create two agencies and invoke the same source ID shape under each; assert no cross-agency read or update.
- [ ] Assert raw HTML never appears in Flue workflow input/events.
- [ ] Run `pnpm --filter @experiment-memory/agent test`; expect PASS with zero external requests.
- [ ] Commit `git commit -m "test: cover Flue ingestion workflows"`.
