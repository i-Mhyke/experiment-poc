# Task 17: Add the deterministic ingestion suite

**Outcome:** URL, cleaning, segmentation, validation, and scoring compose into a stable pipeline.

**Documentation:** [Vitest mocking](https://vitest.dev/guide/mocking), [Vitest snapshots](https://vitest.dev/guide/snapshot)

**Files:** Create `packages/memory/tests/ingestion-pipeline.test.ts` and `fixtures/case-studies/{complete,incomplete,no-experiment}.html`.

**Architecture and code structure:** Export `prepareSourceForExtraction(html, metadata): PreparedSource` from `packages/memory/src/ingestion/index.ts`; it calls the existing cleaner and segmenter without reimplementing either.

- [ ] Write an integration-style unit test that runs each fixture through clean and segment functions.
- [ ] Assert complete fixture retains reported metrics and location labels; incomplete fixture exposes missing context; no-experiment fixture still yields passages.
- [ ] Assert the same fixture always yields identical hashes.
- [ ] Export `prepareSourceForExtraction` as a small composition function, not a second implementation.
- [ ] Run `pnpm --filter @experiment-memory/memory test`; expect PASS.
- [ ] Commit `git commit -m "test: cover deterministic ingestion pipeline"`.
