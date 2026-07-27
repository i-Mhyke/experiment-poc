# Task 45: Add production smoke tests

**Outcome:** A short script confirms the deployed web Worker, private agent binding, database isolation, ingestion, retrieval, and graph screens.

**Documentation:** [Playwright projects](https://playwright.dev/docs/test-projects), [Cloudflare Tail Workers](https://developers.cloudflare.com/workers/observability/logs/tail-workers/), [Wrangler tail](https://developers.cloudflare.com/workers/observability/logs/real-time-logs/)

**Files:**

- Create `apps/web/e2e/production-smoke.spec.ts`.
- Create `scripts/smoke-production.mjs`.
- Create `docs/runbooks/production-smoke-test.md`.

**Architecture and code structure:** `smoke-production.mjs` validates environment and starts the Playwright project; the specification owns browser assertions and returns exact resource IDs for cleanup. The smoke sequence is:

1. Check the web health route.
2. Confirm the configured agent hostname has no public `workers.dev` route.
3. Create two temporary agencies through the test-only seeded setup command.
4. Import the HTML fixture into Agency Alpha and wait for completion.
5. Confirm Memory, Detail, Ask, and Patterns display Alpha data.
6. Confirm Agency Beta cannot see any Alpha ID or text.

- [ ] Require `SMOKE_BASE_URL` and a one-use `SMOKE_SETUP_TOKEN`; refuse localhost in this script.
- [ ] Make setup and teardown target only agency IDs returned by the setup call. Do not delete by broad name or timestamp filters.
- [ ] Record the source ID, workflow run ID, experiment IDs, query ID, and deployment version.
- [ ] Assert the Ask answer has at least one citation and each citation belongs to Alpha.
- [ ] Assert the Patterns experiment total matches the imported experiment count.
- [ ] Tail safe structured logs during the run and confirm they include IDs and stages but no raw HTML, passage text, prompts, database URLs, or API keys.
- [ ] Run `SMOKE_BASE_URL=https://memory.example.com pnpm smoke:production`; expect PASS and a JSON report under `artifacts/smoke/`.
- [ ] Remove both temporary agencies through the exact IDs returned by setup and confirm cleanup succeeded.
- [ ] Commit with `git commit -m "test: add deployed poc smoke checks"`.
