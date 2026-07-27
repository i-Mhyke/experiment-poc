# Task 46: Create extraction and retrieval evaluation fixtures

**Outcome:** A small fixed dataset measures whether the POC extracts the right facts and retrieves grounded evidence before release.

**Documentation:** [OpenAI embeddings guide](https://platform.openai.com/docs/guides/embeddings), [Vitest snapshot testing](https://vitest.dev/guide/snapshot.html), [AgentCN company knowledge recipe](https://www.agentcn.run/recipes/company-knowledge)

**Files:**

- Create `fixtures/case-studies/checkout-test.html`, `pricing-test.html`, and `landing-page-test.html`.
- Create `fixtures/expected/extractions.json`.
- Create `fixtures/expected/questions.json`.
- Create `scripts/evaluate.mjs`.
- Create `packages/memory/src/evaluation/evaluate.ts` and `evaluate.test.ts`.
- Create `docs/evaluation-rubric.md`.

**Architecture and code structure:** Static fixture files contain source truth; the memory package calculates metrics; the script creates the evaluation agency, invokes real application flows, writes the report, and cleans up by exact agency ID. The evaluation contract is:

```ts
type EvaluationReport = {
  extraction: {
    requiredFieldRecall: number;
    supportedFactRate: number;
    agencyLeakCount: number;
  };
  retrieval: {
    citationPrecision: number;
    answerableQuestionSuccess: number;
    unanswerableQuestionRejection: number;
  };
};
```

Expected extraction data identifies accepted normalized values and the passage fragments that support them. Expected questions list allowed experiment and passage IDs, not an exact model sentence.

- [ ] Write unit tests for metric calculations, missing predictions, duplicate citations, and any cross-agency result.
- [ ] Add three independently worded case studies that cover percentage lift, absolute conversion change, and an inconclusive outcome.
- [ ] Mark each expected fact as reported, derived, or inferred and list its required supporting passage.
- [ ] Add at least six questions: three answerable, two unanswerable, and one designed to match a decoy in another agency.
- [ ] Make the evaluator ingest into an isolated evaluation agency, run queries, write a JSON report, and clean up only that agency ID.
- [ ] Set POC gates: required-field recall `>= 0.80`, supported-fact rate `>= 0.95`, citation precision `>= 0.90`, answerable success `>= 0.80`, unanswerable rejection `= 1.00`, and agency leak count `= 0`.
- [ ] Keep model wording out of snapshots; snapshot structured facts, evidence IDs, ranks, and pass/fail metrics.
- [ ] Run `pnpm evaluate`; expect every gate to pass and `artifacts/evaluation/latest.json` to be created.
- [ ] Commit with `git commit -m "test: add memory quality evaluation fixtures"`.
