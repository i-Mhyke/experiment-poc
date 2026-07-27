# Task 26: Implement grounded answer synthesis

**Outcome:** Ask Memory returns a validated answer whose citations are a subset of retrieved evidence.

**Documentation:** [Flue workflows](https://flueframework.com/docs/guide/workflows/), [Flue run observation](https://flueframework.com/docs/guide/react/#observe-a-workflow-run), [OpenAI semantic search](https://developers.openai.com/api/docs/guides/retrieval#semantic-search)

**Files:** Create `apps/agent/src/prompts/synthesize-answer.md`, `apps/agent/src/services/answering.ts`, `apps/agent/src/services/answering.test.ts`, `apps/agent/src/workflows/ask-memory.ts`, and `apps/agent/src/workflows/ask-memory.integration.test.ts`.

**Architecture and code structure:** `answering.ts` builds and validates evidence packets and answer output; `ask-memory.ts` owns transaction boundaries, run events, persistence, and the protected workflow route.

- [ ] Test sufficient evidence, insufficient evidence, citation outside packet, empty question, retrieval failure, and two-agency isolation.
- [ ] Create `memory_queries` first, embed the question, analyze it, retrieve and expand candidates, then assemble at most eight experiments and twelve passages.
- [ ] Prompt rules: answer only from packet; separate reported/derived/inferred; cite IDs; state gaps; never claim the agency said inferred text.
- [ ] Validate `AskMemoryOutputSchema`, then reject any experiment/passage ID absent from the packet.
- [ ] Persist final answer and citations in one agency transaction.
- [ ] Export protected `route` and `runs`; append `FlueAskMemoryWorkflow` migration.
- [ ] Emit only safe stage logs; do not emit private reasoning.
- [ ] Run `pnpm --filter @experiment-memory/agent test -- answering.test.ts ask-memory.integration.test.ts`, `pnpm --filter @experiment-memory/agent build`, and `pnpm --filter @experiment-memory/agent exec wrangler deploy --dry-run`; expect PASS.
- [ ] Commit `git commit -m "feat: answer questions from experiment memory"`.
