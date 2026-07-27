# Task 16: Validate evidence and calculate scores

**Outcome:** Only grounded candidates become visible records.

**Documentation:** [JavaScript Unicode normalization](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize)

**Files:** Create `packages/memory/src/evidence/{validate-excerpt,validate-numbers}.ts`, `packages/memory/src/scoring/{completeness,confidence}.ts`, and `packages/memory/tests/evidence-and-scoring.test.ts`.

**Architecture and code structure:** Evidence modules return validation issues without changing candidates; scoring modules accept validated structured data and return `scoreCompleteness` plus `scoreConfidence`. `validateCandidateEvidence` composes the evidence checks.

- [ ] Test whitespace/case normalization, Unicode punctuation, percentages, currencies, comma-separated numbers, decimal values, false substring matches, and passage ownership.
- [ ] Evidence normalization may collapse whitespace and normalize Unicode but must not remove digits, currency, percent, minus signs, or decimal separators.
- [ ] Extract numeric tokens from every reported result and require each normalized token in at least one cited excerpt.
- [ ] Calculate seven explicit completeness booleans and `presentCount`.
- [ ] Implement confidence exactly as the design: high requires direct evidence, intervention, quantitative outcome, and at least 5/7; medium requires direct intervention/outcome; otherwise low.
- [ ] Return machine-readable reasons and `needsReview` for excerpt or numeric mismatch.
- [ ] Run `pnpm --filter @experiment-memory/memory test -- evidence-and-scoring.test.ts`; expect PASS.
- [ ] Commit `git commit -m "feat: validate evidence and score experiments"`.
