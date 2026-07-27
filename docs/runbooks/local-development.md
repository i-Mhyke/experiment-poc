# Local development

The experiment-memory POC runs as two Cloudflare Workers locally:

- `apps/agent` on `http://localhost:8788`
- `apps/web` on `http://localhost:8787`

The browser only talks to the web Worker. Agent calls go through the web Worker's `/api/flue/*` proxy and the `AGENT` service binding.

## Prerequisites

1. Node `>=22.19.0` and pnpm `11.9.0`
2. A disposable Neon branch for development
3. Copies of `.dev.vars.example` in both Worker directories:
   - `apps/web/.dev.vars`
   - `apps/agent/.dev.vars`

## Database setup

1. Create a Neon development branch.
2. Set `MIGRATION_DATABASE_URL` to the branch owner connection string.
3. Set `DATABASE_URL` to the restricted runtime role connection string.
4. Apply migrations:

```bash
pnpm db:migrate
```

## Start both Workers

```bash
pnpm dev
```

`scripts/dev.mjs` starts the agent Worker first on port `8788`, then the web Worker on port `8787`, forwards `SIGINT`/`SIGTERM`, and exits non-zero if either child fails.

Individual commands:

```bash
pnpm dev:agent
pnpm dev:web
```

## Default HTML fixture

Use the checked-in checkout case study for manual import testing:

`fixtures/case-studies/checkout-test.html`

In the Memory screen, choose **Import source**, upload that file, and wait for ingestion to complete. The browser should not call port `8788` directly.

## URLs

- Web app: `http://localhost:8787`
- Agent Worker (local only): `http://localhost:8788`

## Secrets

`.dev.vars.example` lists the required variable names:

- `DATABASE_URL`
- `MIGRATION_DATABASE_URL`
- `OPENAI_API_KEY`
- `FLUE_INTERNAL_TOKEN`
- `AGENT_BASE_URL` (optional local override; leave blank to use the service binding)

Do not commit real `.dev.vars` files.
