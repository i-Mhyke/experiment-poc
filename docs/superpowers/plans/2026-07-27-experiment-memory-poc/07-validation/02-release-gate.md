# Task 47: Define and run the POC release gate

**Outcome:** One documented command checks types, tests, database isolation, Worker builds, evaluation scores, all four screens, and the production deployment.

**Documentation:** [pnpm recursive commands](https://pnpm.io/cli/recursive), [Vitest coverage](https://vitest.dev/guide/coverage.html), [Playwright reporters](https://playwright.dev/docs/test-reporters), [Wrangler deploy](https://developers.cloudflare.com/workers/wrangler/commands/#deploy)

**Files:**

- Create `scripts/release-check.mjs`.
- Create `docs/runbooks/release-checklist.md`.
- Update root `package.json`.

**Architecture and code structure:** The Node script executes named root scripts in a fixed sequence and stops at the first non-zero exit. The Markdown checklist records manual and deployed evidence. The command order is:

```txt
pnpm release:check
1. format check
2. lint
3. typecheck
4. unit tests
5. database integration and RLS tests
6. Worker builds and Wrangler dry runs
7. evaluation fixtures
8. Playwright four-screen suite
```

The script runs steps in order, exits at the first failure, and prints the failing command. Deployment remains a separate explicit command after the local release gate passes.

- [ ] Add `release:check` and ensure it calls named package scripts rather than embedding tool-specific commands twice.
- [ ] Require a disposable Neon branch for integration tests; refuse a database URL whose host or database name matches the configured production fingerprint.
- [ ] List the expected evidence for each gate in the checklist: command, date, commit SHA, result, and artifact path.
- [ ] Include manual checks for HTML-default import, URL import, all four screens, citations, cross-agency URLs, agent route privacy, and safe logs.
- [ ] Include rollback instructions: redeploy the previous web and agent Worker versions and do not reverse a database migration that has accepted production writes.
- [ ] Run `pnpm release:check`; expect all eight stages to pass.
- [ ] Deploy agent then web, run `pnpm smoke:production`, and attach `artifacts/smoke/*.json` plus `artifacts/evaluation/latest.json` to the checklist.
- [ ] Confirm the release only when agency leak count is zero and every RLS test passes.
- [ ] Commit with `git commit -m "docs: add poc release gate"`.
