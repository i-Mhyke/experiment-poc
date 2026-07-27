# Task 43: Make the two-Worker stack run locally

**Outcome:** One command starts the TanStack Start web Worker and Flue agent Worker with the same contracts and bindings used in production.

**Documentation:** [Cloudflare Workers local development](https://developers.cloudflare.com/workers/development-testing/), [Wrangler dev](https://developers.cloudflare.com/workers/wrangler/commands/#dev), [Cloudflare local service bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/#local-development), [Flue Cloudflare deployment](https://flueframework.com/docs/ecosystem/deploy/cloudflare/)

**Files:**

- Create `scripts/dev.mjs`.
- Create `.dev.vars.example`.
- Update `package.json`, `apps/web/wrangler.jsonc`, and `apps/agent/wrangler.jsonc`.
- Create `docs/runbooks/local-development.md`.
- Create `scripts/dev.test.mjs`.

**Architecture and code structure:**

```txt
pnpm dev
├── starts apps/agent on 8788
└── starts apps/web on 8787
    └── binds AGENT to the local agent Worker
```

`scripts/dev.mjs` uses Node `child_process.spawn` with inherited output, forwards `SIGINT`/`SIGTERM` to both children, and exits non-zero when either process fails. It does not copy secrets between files.

- [ ] Write a failing process test that stubs both child commands and checks startup arguments, signal forwarding, and failure propagation.
- [ ] Add root scripts `dev`, `dev:web`, `dev:agent`, `db:migrate`, `test`, `typecheck`, and `build`.
- [ ] Put only variable names and safe sample values in `.dev.vars.example`: `DATABASE_URL`, `MIGRATION_DATABASE_URL`, `OPENAI_API_KEY`, `FLUE_INTERNAL_TOKEN`, and `AGENT_BASE_URL`.
- [ ] Configure the web Worker to reach the local agent through the same `AGENT` binding name used in production.
- [ ] Document Neon branch creation, migration, `.dev.vars` placement, fixture seeding, and both local URLs.
- [ ] Keep the default HTML fixture in the repository and document its import path.
- [ ] Run `pnpm test -- scripts/dev.test.mjs`; expect PASS.
- [ ] Run `pnpm dev`, load `http://localhost:8787`, and complete the HTML import with no request sent to port 8788 from the browser.
- [ ] Commit with `git commit -m "chore: add local two-worker development"`.
