# Task 21: Add embedding recovery

**Outcome:** Missing or stale vectors can be regenerated without repeating extraction.

**Documentation:** [Flue workflow invocation](https://flueframework.com/docs/guide/workflows/#invoke-a-workflow), [OpenAI embedding dimensions](https://developers.openai.com/api/docs/guides/embeddings#obtaining-the-embeddings)

**Files:** Create `apps/agent/src/workflows/reembed-source.ts`, `apps/agent/src/workflows/reembed-source.test.ts`, `apps/agent/src/services/reembedding.ts`, and `apps/agent/src/services/reembedding.test.ts`.

**Architecture and code structure:** `reembedding.ts` selects and updates stale vector rows through `AgencyTx`; `reembed-source.ts` exposes the protected workflow with `{agencyId,sourceId}` input.

- [ ] Test missing vectors, stale content hash, current vectors, partial API failure, and other-agency source ID.
- [ ] Load only scoped passage and experiment rows whose vector is null or whose embedding content hash/model/version differs.
- [ ] Batch embed, update vectors and metadata in one agency transaction, and set source to ready only when none remain stale.
- [ ] Export protected `route` and `runs`; append `FlueReembedSourceWorkflow` migration.
- [ ] Run `pnpm --filter @experiment-memory/agent test -- reembedding.test.ts reembed-source.test.ts`, `pnpm --filter @experiment-memory/agent build`, and `pnpm --filter @experiment-memory/agent exec wrangler deploy --dry-run`; expect PASS.
- [ ] Commit `git commit -m "feat: recover stale memory embeddings"`.
