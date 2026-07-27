# Task 25: Expand candidates through CRO relationships

**Outcome:** Retrieval finds experiments connected through shared problems, interventions, metrics, funnel stages, and learnings.

**Documentation:** [PostgreSQL joins](https://www.postgresql.org/docs/current/tutorial-join.html), [PostgreSQL `WITH` queries](https://www.postgresql.org/docs/current/queries-with.html)

**Files:** Create `packages/memory/src/retrieval/expand-graph.ts` and `packages/memory/src/retrieval/expand-graph.test.ts`; modify `apps/agent/src/services/retrieval.ts` and `apps/agent/src/services/retrieval.integration.test.ts`.

**Architecture and code structure:** Database repositories return agency-stamped edges; pure function `expandGraph(seedCandidates, edges): GraphExpansion[]` validates allowed paths and scores them before the agent service re-ranks candidates.

- [ ] Test metric→experiment, problem→experiment→intervention, experiment→learning, duplicate paths, maximum two hops, and agency mismatch.
- [ ] Seed graph expansion with matched concept IDs and the top six pre-graph candidates.
- [ ] Allow only approved relation sequences; reject cycles and paths crossing agency.
- [ ] Assign graph score 1.0 to direct requested-concept edges and 0.5 to approved two-hop edges; combine it with taxonomy inside the existing 0.20 component.
- [ ] Attach human-readable reasons such as `Same metric: AOV` and supporting path IDs.
- [ ] Re-rank after expansion and retain 12 candidates.
- [ ] Run `pnpm --filter @experiment-memory/memory test -- expand-graph.test.ts` and `pnpm --filter @experiment-memory/agent test -- retrieval.integration.test.ts`; expect PASS.
- [ ] Commit `git commit -m "feat: expand retrieval through CRO graph"`.
