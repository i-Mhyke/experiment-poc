# Production smoke test

`scripts/smoke-production.mjs` validates a deployed environment and runs the Playwright production smoke project.

## Required environment

- `SMOKE_BASE_URL` — deployed web Worker URL
- `SMOKE_SETUP_TOKEN` — one-use token for the test-only agency setup endpoint

The script refuses `localhost` targets.

Optional:

- `SMOKE_AGENT_HOST` — hostname that must not expose a public `workers.dev` route

## Run

```bash
SMOKE_BASE_URL=https://memory.example.com \
SMOKE_SETUP_TOKEN=replace-me \
pnpm smoke:production
```

## Sequence

1. Check the web health route
2. Confirm the configured agent hostname has no public `workers.dev` route
3. Create two temporary agencies through the test-only setup command
4. Import `fixtures/case-studies/checkout-test.html` into Agency Alpha and wait for completion
5. Confirm Memory, Detail, Ask, and Patterns display Alpha data
6. Confirm Agency Beta cannot see any Alpha ID or text
7. Remove both temporary agencies by exact ID and confirm cleanup

## Artifacts

JSON reports are written to `artifacts/smoke/`.

## Safe logging

Tail logs during the run and confirm they include IDs and stages but no raw HTML, passage text, prompts, database URLs, or API keys.
