# Evaluation rubric

The POC uses a fixed fixture dataset under `fixtures/` to measure extraction and retrieval quality before release.

## Fixtures

- `fixtures/case-studies/checkout-test.html` — percentage lift outcome
- `fixtures/case-studies/pricing-test.html` — absolute conversion change
- `fixtures/case-studies/landing-page-test.html` — inconclusive outcome
- `fixtures/expected/extractions.json` — normalized facts and supporting passage fragments
- `fixtures/expected/questions.json` — answerable, unanswerable, and decoy questions

## Metrics

```ts
type EvaluationReport = {
  extraction: {
    requiredFieldRecall: number
    supportedFactRate: number
    agencyLeakCount: number
  }
  retrieval: {
    citationPrecision: number
    answerableQuestionSuccess: number
    unanswerableQuestionRejection: number
  }
}
```

## Gates

| Metric | Gate |
| --- | --- |
| Required-field recall | `>= 0.80` |
| Supported-fact rate | `>= 0.95` |
| Citation precision | `>= 0.90` |
| Answerable success | `>= 0.80` |
| Unanswerable rejection | `= 1.00` |
| Agency leak count | `= 0` |

## Run

```bash
pnpm evaluate
```

Offline fixture evaluation writes `artifacts/evaluation/latest.json`.

Set `EVALUATE_LIVE=1` with `DATABASE_URL` and `OPENAI_API_KEY` to run the live evaluation agency workflow against real ingestion and retrieval.

## Fact provenance

Each expected fact is marked `reported`, `derived`, or `inferred` and lists the passage fragments that must support it. Question fixtures list allowed experiment and passage IDs rather than exact model wording.
