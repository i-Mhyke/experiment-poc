# POC release checklist

Record evidence for each gate with command, date, commit SHA, result, and artifact path.

## Automated gate

```bash
pnpm release:check
```

Order:

1. `pnpm format:check`
2. `pnpm lint`
3. `pnpm typecheck`
4. `pnpm test`
5. `pnpm --filter @experiment-memory/database test:integration` (skipped when `DATABASE_URL` is unset; refuses production fingerprints)
6. `pnpm deploy:check`
7. `pnpm evaluate`
8. `pnpm test:e2e`

## Manual checks

- HTML-default import using `fixtures/case-studies/checkout-test.html`
- URL import against a fixture server
- All four screens: Memory, Detail, Ask, Patterns
- Ask citations link to Alpha evidence only
- Cross-agency URLs do not leak records
- Agent route remains private (`workers_dev: false`)
- Logs contain IDs and stages only

## Deployed evidence

After deploy:

```bash
pnpm smoke:production
```

Attach:

- `artifacts/smoke/*.json`
- `artifacts/evaluation/latest.json`

## Release criteria

- Agency leak count is zero
- Every RLS test passes
- Evaluation gates pass

## Rollback

1. Redeploy the previous web Worker version
2. Redeploy the previous agent Worker version
3. Do not reverse a database migration that has accepted production writes
