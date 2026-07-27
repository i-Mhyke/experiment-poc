# Task 36: Validate Experiment Detail end to end

**Outcome:** Browser tests prove that detail data, evidence provenance, and graph links are useful and agency-isolated.

**Documentation:** [Playwright locators](https://playwright.dev/docs/locators), [Playwright accessibility testing](https://playwright.dev/docs/accessibility-testing)

**Files:**

- Create `apps/web/e2e/experiment-detail.spec.ts`.
- Update `apps/web/e2e/fixtures/agencies.ts` with a related-experiment seed helper.

**Architecture and code structure:** The browser test seeds all evidence types and a related edge, then follows one route path through provenance and graph navigation. The test flow is:

1. Seed two related Alpha experiments with reported, derived, and inferred evidence.
2. Open the first experiment and assert the structured summary.
3. Expand each evidence group and assert source, passage locator, and confidence.
4. Follow the graph relation to the second Alpha experiment.
5. Replace the route agency with Beta and assert 404 without leaked content.

- [ ] Check that a stored HTML source displays a filename instead of an invented live URL.
- [ ] Check that external source links use `rel="noreferrer"` and open in a new tab.
- [ ] Check keyboard access to evidence groups and excerpt expansion.
- [ ] Run `pnpm --filter web e2e -- experiment-detail.spec.ts`; expect PASS.
- [ ] Run `pnpm --filter web test -- experiment-detail`; expect unit and browser suites to agree on evidence labels.
- [ ] Commit with `git commit -m "test(web): cover experiment detail flow"`.
