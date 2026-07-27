# Task 33: Validate the Experiment Memory screen end to end

**Outcome:** Automated browser tests prove that an agency can import, find, filter, and open its experiments while another agency sees none of them.

**Documentation:** [Playwright test assertions](https://playwright.dev/docs/test-assertions), [Playwright file uploads](https://playwright.dev/docs/input#upload-files), [Playwright network events](https://playwright.dev/docs/network)

**Files:**

- Create `apps/web/e2e/experiment-memory.spec.ts`.
- Create `apps/web/e2e/fixtures/agencies.ts`.
- Create `apps/web/e2e/fixtures/case-study.html`.
- Update `apps/web/playwright.config.ts`.

**Architecture and code structure:** The Playwright specification owns the complete screen journey; shared agency helpers own fixture setup and exact-ID cleanup. The test flow is:

1. Seed Agency Alpha and Agency Beta.
2. Open Alpha Memory and import `case-study.html`.
3. Wait for ingestion to complete and assert that at least one row appears.
4. Search for the fixture hypothesis, filter by its status, and open its detail page.
5. Open Beta Memory and assert that the Alpha title, source, and experiment ID are absent.

- [ ] Keep the fixture to one small, deterministic case study containing a title, hypothesis, variant, result, and metric.
- [ ] Stub OpenAI only in the default CI project; add a separate opt-in project for a real OpenAI smoke test.
- [ ] Assert the browser sends workflow calls to `/api/flue`, not an agent hostname.
- [ ] Assert HTML is the initial import mode and URL mode remains selectable.
- [ ] Capture a screenshot only on failure and retain the Playwright trace on the first retry.
- [ ] Run `pnpm --filter web e2e -- experiment-memory.spec.ts`; expect all Chromium cases to pass.
- [ ] Repeat once without the OpenAI stub using the smoke-test environment; record the run ID in the release checklist.
- [ ] Commit with `git commit -m "test(web): cover experiment memory flow"`.
