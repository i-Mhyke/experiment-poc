# Cloudflare deployment

Deployment order:

1. Validate Wrangler configuration
2. Run typecheck, tests, and builds
3. Apply database migrations with `MIGRATION_DATABASE_URL`
4. Deploy the agent Worker
5. Deploy the web Worker

## Worker names

- Agent: `experiment-memory-agent`
- Web: `experiment-memory-web`

## Binding shape

The web Worker binds to the private agent Worker:

```jsonc
{
  "services": [{ "binding": "AGENT", "service": "experiment-memory-agent" }]
}
```

The agent Worker sets `workers_dev: false` so it is not exposed on a public `workers.dev` route.

## Secrets

Store these with `wrangler secret put`:

- Web: `DATABASE_URL`, `FLUE_INTERNAL_TOKEN`
- Agent: `DATABASE_URL`, `OPENAI_API_KEY`, `FLUE_INTERNAL_TOKEN`

Keep model names and other non-secret configuration in `vars`.

## Commands

```bash
pnpm deploy:check
pnpm deploy
```

`scripts/deploy.mjs` stops on the first failed command and never prints secret values.

## Dry runs

```bash
pnpm --filter @experiment-memory/agent deploy:dry-run
pnpm --filter @experiment-memory/web deploy:dry-run
```
