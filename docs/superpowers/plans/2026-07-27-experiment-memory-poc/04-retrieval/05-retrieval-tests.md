# Task 27: Create the retrieval golden suite

**Outcome:** Retrieval quality and grounding are measurable before the UI is built.

**Documentation:** [Flue evals](https://flueframework.com/docs/guide/evals/), [Vitest parameterized tests](https://vitest.dev/api/#test-each)

**Files:** Create `fixtures/retrieval/cases.json`, `apps/agent/tests/retrieval-golden.test.ts`, and `scripts/report-retrieval-eval.mjs`.

**Architecture and code structure:** The JSON fixture defines cases, the Vitest file computes results from injected embeddings and synthesis output, and the report script writes JSON plus Markdown with recall, citation validity, abstention, and agency-leak counts.

- [ ] Add at least 12 cases covering AOV, CAC, acquisition, retention, qualitative evidence, no evidence, synonyms, and cross-agency lookalikes.
- [ ] Each case declares expected experiment IDs, forbidden IDs, minimum evidence strength, and whether abstention is expected.
- [ ] Run retrieval with fixture embeddings and synthesis outputs; compute top-8 recall and exact citation validity.
- [ ] Fail the suite on any forbidden agency ID, invalid citation, or failed expected abstention.
- [ ] Write observed measurements; do not invent a release threshold until the baseline is recorded.
- [ ] Run `pnpm --filter @experiment-memory/agent test -- retrieval-golden.test.ts` and `node scripts/report-retrieval-eval.mjs`; expect JSON and Markdown files under ignored `tmp/retrieval-eval`.
- [ ] Commit fixtures and test code with `git commit -m "test: add retrieval golden suite"`.
