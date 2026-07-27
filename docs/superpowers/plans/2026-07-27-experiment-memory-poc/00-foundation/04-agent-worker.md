# Task 4: Scaffold the Flue Worker

**Outcome:** A protected Flue Worker builds for Cloudflare and exposes health plus discovered workflows.

**Documentation:** [Flue project layout](https://flueframework.com/docs/guide/project-layout/), [Flue routing](https://flueframework.com/docs/guide/routing/), [Flue Cloudflare deployment](https://flueframework.com/docs/ecosystem/deploy/cloudflare/)

**Files:** Create `apps/agent/package.json`, `tsconfig.json`, `flue.config.ts`, `wrangler.jsonc`, `src/app.ts`, `src/app.test.ts`, `src/auth/internal.ts`, and `src/auth/internal.test.ts`.

**Architecture and code structure:** `src/app.ts` composes Hono, Flue routes, and middleware; `src/auth/internal.ts` exports `requireInternalToken`. The build produces Worker `experiment-memory-agent`.

- [ ] Write middleware tests for missing token → 401, short configured token → 503, wrong token → 401, and matching bearer token → next middleware.
- [ ] Add dependencies matching the reference agent: `@flue/runtime@^1.0.0-beta.9`, `@flue/sdk@^1.0.0-beta.9`, `agents@^0.14.5`, `hono`, and `valibot`; add `@flue/cli@^1.0.0-beta.9`, `wrangler@^4.113.0`, TypeScript, and Vitest as dev dependencies.
- [ ] Configure `flue.config.ts` with target `cloudflare`.
- [ ] Implement SHA-256 digest comparison in `internal.ts`; accept only `Authorization: Bearer <token>` and never query-string credentials.
- [ ] Create a Hono app with `/health`, apply middleware to `/workflows/*` and `/runs/*`, and mount `flue()` at `/`.
- [ ] Configure Wrangler with `nodejs_compat`, compatibility date `2026-06-01`, and the first migration containing `FlueRegistry`. Tasks 19, 21, and 26 append generated classes; deployed migration history is never rewritten.
- [ ] Add scripts `dev`, `build`, `deploy`, `deploy:dry-run`, `typecheck`, `test`, and `check` using the generated Flue config path.
- [ ] Run `pnpm --filter @experiment-memory/agent test -- internal.test.ts app.test.ts`, `pnpm --filter @experiment-memory/agent typecheck`, `pnpm --filter @experiment-memory/agent exec flue build --target cloudflare`, and `pnpm --filter @experiment-memory/agent exec wrangler deploy --dry-run`; expect PASS.
- [ ] Commit `git commit -m "feat: scaffold protected Flue worker"`.
