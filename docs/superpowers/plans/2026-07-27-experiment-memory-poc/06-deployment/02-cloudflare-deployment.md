# Task 44: Configure Cloudflare deployment

**Outcome:** The web and agent Workers deploy with a private service binding, Neon connectivity, Flue migrations, and no public production agent route.

**Documentation:** [Cloudflare service bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/), [Cloudflare disable `workers.dev`](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/), [Cloudflare environment variables](https://developers.cloudflare.com/workers/configuration/environment-variables/), [Wrangler secrets](https://developers.cloudflare.com/workers/configuration/secrets/), [Flue Cloudflare deployment](https://flueframework.com/docs/ecosystem/deploy/cloudflare/), [Neon serverless driver](https://neon.com/docs/serverless/serverless-driver)

**Files:**

- Update `apps/web/wrangler.jsonc` and `apps/agent/wrangler.jsonc`.
- Create `scripts/deploy.mjs`.
- Create `scripts/verify-config.mjs`.
- Create `docs/runbooks/cloudflare-deployment.md`.
- Create `scripts/verify-config.test.mjs`.

**Architecture and code structure:** Keep one Wrangler file per Worker. The deployment script validates both configurations, applies migrations, deploys the agent, then deploys the web Worker. The production binding shape is:

```jsonc
// apps/web/wrangler.jsonc
{
  "services": [{ "binding": "AGENT", "service": "experiment-memory-agent" }]
}

// apps/agent/wrangler.jsonc
{
  "workers_dev": false
}
```

The deployment order is database migrations, agent Worker, then web Worker. `scripts/deploy.mjs` stops on the first failed command and never prints secret values.

- [ ] Write failing config tests for a missing `AGENT` binding, a public agent `workers.dev` route, absent compatibility date, and required variables placed in plain configuration.
- [ ] Configure the agent Worker name `experiment-memory-agent` and web Worker name `experiment-memory-web`.
- [ ] Bind the web Worker's `AGENT` service to the agent Worker and add the generated `Fetcher` type.
- [ ] Set `workers_dev: false` on the agent. Route no custom public domain to it for the POC.
- [ ] Put non-secret model names in `vars`; store database URLs, OpenAI key, and internal token with `wrangler secret put`.
- [ ] Apply PostgreSQL migrations with `MIGRATION_DATABASE_URL`; run both Workers with the restricted `DATABASE_URL`.
- [ ] Run Flue migration generation before deploy and include generated Durable Object migration entries in version control.
- [ ] Add `pnpm deploy:check` and `pnpm deploy`; make deploy call `check`, tests, builds, migrations, agent deploy, then web deploy.
- [ ] Run `pnpm deploy:check`; expect a zero exit code and no secret values in output.
- [ ] Run `pnpm --filter agent exec wrangler deploy --dry-run` and `pnpm --filter web exec wrangler deploy --dry-run`; expect both bundles to build.
- [ ] Commit with `git commit -m "chore: configure cloudflare worker deployment"`.
