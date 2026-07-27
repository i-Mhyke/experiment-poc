# Task 24: Merge structured, full-text, and semantic search

**Outcome:** One deterministic function returns ranked agency-scoped candidates with component scores.

**Documentation:** [Drizzle vector similarity](https://orm.drizzle.team/docs/guides/vector-similarity-search), [PostgreSQL ranking](https://www.postgresql.org/docs/current/textsearch-controls.html#TEXTSEARCH-RANKING)

**Files:** Create `packages/memory/src/retrieval/rank-candidates.ts`, `packages/memory/src/retrieval/rank-candidates.test.ts`, `apps/agent/src/services/retrieval.ts`, and `apps/agent/src/services/retrieval.integration.test.ts`.

**Architecture and code structure:** The agent service fetches three database lanes through `AgencyTx`; the memory package merges plain candidate arrays. Export `retrieveCandidates(tx, analysis, queryVector): Promise<RankedCandidate[]>`.

- [ ] Write tests for each lane, duplicate IDs, absent lane scores, deterministic tie order, 12-result cap, and two-agency isolation.
- [ ] Fetch at most 30 candidates per lane concurrently inside the same agency transaction.
- [ ] Normalize full-text scores by the maximum non-zero score in the lane; semantic scores are already 0–1; taxonomy score is matched requested concepts divided by requested concepts.
- [ ] Merge by experiment ID and calculate `0.50*semantic + 0.30*text + 0.20*taxonomyGraph`.
- [ ] Break ties by confidence label, completeness count, then experiment ID.
- [ ] Persist the top 12 component scores and reasons in `query_candidates`.
- [ ] Run `pnpm --filter @experiment-memory/memory test -- rank-candidates.test.ts` and `pnpm --filter @experiment-memory/agent test -- retrieval.integration.test.ts`; expect PASS.
- [ ] Commit `git commit -m "feat: rank hybrid memory candidates"`.
