# Task 19: Implement literal extraction workflow

**Outcome:** A Flue run loads one stored source, prepares passages, and returns validated literal CRO candidates.

**Documentation:** [Flue workflows](https://flueframework.com/docs/guide/workflows/), [Flue workflow testing](https://flueframework.com/docs/guide/workflows/), [Flue schemas](https://flueframework.com/docs/guide/workflows/#create-a-workflow)

**Files:** Create `apps/agent/src/prompts/extract-cro.md`, `apps/agent/src/services/extraction.ts`, `apps/agent/src/services/extraction.test.ts`, `apps/agent/src/workflows/ingest-source.ts`, and `apps/agent/src/workflows/ingest-source.test.ts`.

**Consumes:** `IngestSourceInputSchema`, source repositories, deterministic ingestion functions, model config.

**Architecture and code structure:** `extraction.ts` exports `extractLiteralCandidates(context, passages)`; `ingest-source.ts` owns Flue stage order, protected routes, and the validated `ingest-source` workflow contract.

- [ ] Write workflow tests for uploaded HTML, URL source, invalid passage IDs, invalid output then schema repair, and second invalid output.
- [ ] Prompt rules: extract only stated facts; use supplied passage IDs; copy exact excerpts; use null; classify experiment/intervention/observation/strategy; do not derive learnings.
- [ ] Batch passages by at most six passages and 14,000 characters; ask Flue `session.prompt` for the Valibot candidate array.
- [ ] On invalid output, send only validation issues and the previous structured output for one repair turn.
- [ ] Export `route` and `runs` using internal-token middleware.
- [ ] Append `FlueIngestSourceWorkflow` as a new SQLite class in Wrangler migration history.
- [ ] Initially stop after candidate extraction and return counts in tests; normalization is connected by the next task.
- [ ] Run `pnpm --filter @experiment-memory/agent test -- extraction.test.ts ingest-source.test.ts`, `pnpm --filter @experiment-memory/agent exec flue build --target cloudflare`, and `pnpm --filter @experiment-memory/agent exec wrangler deploy --dry-run`; expect PASS.
- [ ] Commit `git commit -m "feat: extract literal CRO records"`.
