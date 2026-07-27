# Task 20: Normalize, validate, embed, and persist ingestion

**Outcome:** `ingest-source` reaches a terminal ready, needs-embedding, or failed state with stored records.

**Documentation:** [Flue structured workflow output](https://flueframework.com/docs/guide/workflows/), [Flue logging/events](https://flueframework.com/docs/api/events-reference/), [AgentCN Company Knowledge](https://www.agentcn.run/docs/agents/flue/company-knowledge)

**Files:** Create `apps/agent/src/prompts/normalize-cro.md`, `apps/agent/src/services/{normalization,persistence}.ts`, `apps/agent/src/services/normalization.test.ts`, and `apps/agent/src/services/persistence.integration.test.ts`; modify `apps/agent/src/workflows/ingest-source.ts`.

**Architecture and code structure:** `normalizeCandidates` resolves taxonomy and validates normalized output; `persistExtraction` accepts `AgencyTx` and writes one complete batch; the workflow composes them and returns final `IngestSourceOutput`.

- [ ] Write failing tests for taxonomy alias resolution, ambiguous model normalization, evidence mismatch to needs-review, duplicate collapse, zero-record ready source, and embedding failure.
- [ ] Run code-based alias matching first; send only unresolved concepts and validated candidates to a separate normalization session.
- [ ] Prompt rules: label derived/inferred learning; do not change quotes, numbers, passage IDs, agency, or source ID.
- [ ] Run evidence validation and scoring after normalization; fingerprint duplicates by record type, normalized intervention, metrics, and evidence passage.
- [ ] Persist client, experiments, metrics, concepts, learnings, and evidence in one agency transaction.
- [ ] Build deterministic experiment search documents, embed passages and experiments, and update source/run status.
- [ ] If embeddings fail, commit extracted records with source `needs_embedding`; all other failed transactions roll back record writes and finish the run as failed.
- [ ] Emit safe stage logs matching the UI labels.
- [ ] Run `pnpm --filter @experiment-memory/agent test -- normalization.test.ts persistence.integration.test.ts`, `pnpm --filter @experiment-memory/agent test`, `pnpm --filter @experiment-memory/agent build`, and `pnpm --filter @experiment-memory/agent exec wrangler deploy --dry-run`; expect PASS.
- [ ] Commit `git commit -m "feat: complete ingestion workflow"`.
