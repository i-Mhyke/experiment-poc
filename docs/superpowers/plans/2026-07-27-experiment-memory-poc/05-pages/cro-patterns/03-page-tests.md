# Task 42: Validate CRO Patterns end to end

**Outcome:** Browser tests prove that aggregate counts match the active agency's imported experiments and that every drill-down link is valid.

**Documentation:** [Playwright parameterized tests](https://playwright.dev/docs/test-parameterize), [Playwright test isolation](https://playwright.dev/docs/browser-contexts)

**Files:**

- Create `apps/web/e2e/cro-patterns.spec.ts`.
- Update `apps/web/e2e/fixtures/agencies.ts` with pattern seed helpers.

**Architecture and code structure:** The specification seeds overlapping labels in two isolated browser contexts and verifies counts plus drill-down routes. The test flow is:

1. Seed three Alpha experiments, two sharing a tactic and channel.
2. Seed Beta with the same labels plus a different outcome.
3. Open Alpha Patterns and assert exact totals and the repeated count of two.
4. Expand the repeated row and follow both Alpha experiment links.
5. Open Beta Patterns in an isolated browser context and assert its independent totals.

- [ ] Assert singleton labels do not appear under repeated patterns.
- [ ] Assert the descriptive-not-causal note is visible.
- [ ] Assert each proportional bar has an accessible text equivalent.
- [ ] Run `pnpm --filter web e2e -- cro-patterns.spec.ts`; expect PASS.
- [ ] Run the suite twice with reversed agency seed order; expect identical per-agency results.
- [ ] Commit with `git commit -m "test(web): cover cro pattern summaries"`.
