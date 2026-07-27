# Task 23: Parse CRO query concepts

**Outcome:** Known metrics, funnel stages, channels, and aliases are detected without a model call.

**Documentation:** [PostgreSQL web search syntax](https://www.postgresql.org/docs/current/textsearch-controls.html#TEXTSEARCH-PARSING-QUERIES)

**Files:** Create `packages/memory/src/taxonomy/{aliases,match-concepts}.ts`, `packages/memory/src/retrieval/query-analysis.ts`, and `packages/memory/src/retrieval/query-analysis.test.ts`.

**Architecture and code structure:** Alias modules contain readonly domain data; `analyzeQuery(question): QueryAnalysis` composes normalization and matching without database or model dependencies.

- [ ] Test CAC/acquisition cost, AOV/order value, CVR/conversion rate, new customer phrases, retention phrases, punctuation, case, and false partial matches.
- [ ] Define canonical alias maps as readonly data; normalize Unicode/case/whitespace but preserve the original question.
- [ ] Return canonical concepts, token set, and full-text query text; do not attempt free-form inference.
- [ ] Ensure overlapping aliases choose the longest exact phrase.
- [ ] Run `pnpm --filter @experiment-memory/memory test -- query-analysis.test.ts`; expect PASS.
- [ ] Commit `git commit -m "feat: analyze CRO memory questions"`.
