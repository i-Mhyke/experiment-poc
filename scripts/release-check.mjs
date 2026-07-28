import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..')

const PRODUCTION_DB_FINGERPRINTS = ['experiment_memory_prod', 'ep-production']

function runStep(label, command, args, options = {}) {
  console.log(`\n==> ${label}`)
  const result = spawnSync(command, args, {
    cwd: rootDir,
    stdio: 'inherit',
    env: process.env,
    ...options,
  })

  if (result.status !== 0) {
    console.error(`\nRelease gate failed at: ${label}`)
    process.exit(result.status ?? 1)
  }
}

function assertDisposableDatabaseUrl() {
  const databaseUrl = process.env.DATABASE_URL ?? process.env.MIGRATION_DATABASE_URL
  if (!databaseUrl) {
    console.log('Skipping database integration tests: DATABASE_URL is not set')
    return
  }

  const fingerprint = PRODUCTION_DB_FINGERPRINTS.find((value) =>
    databaseUrl.includes(value),
  )
  if (fingerprint) {
    console.error(
      `Refusing release check against production database fingerprint: ${fingerprint}`,
    )
    process.exit(1)
  }
}

runStep('format check', 'pnpm', ['format:check'])
runStep('lint', 'pnpm', ['lint'])
runStep('typecheck', 'pnpm', ['typecheck'])
runStep('unit tests', 'pnpm', ['test'])

assertDisposableDatabaseUrl()
if (process.env.DATABASE_URL || process.env.MIGRATION_DATABASE_URL) {
  runStep('database integration tests', 'pnpm', [
    '--filter',
    '@experiment-memory/database',
    'test:integration',
  ])
} else {
  console.log('\n==> database integration tests (skipped: no DATABASE_URL)')
}

runStep('worker builds and wrangler dry runs', 'pnpm', ['deploy:check'])
runStep('evaluation fixture structure', 'pnpm', [
  '--filter',
  '@experiment-memory/memory',
  'exec',
  'vitest',
  'run',
  'src/evaluation/fixture-eval.test.ts',
])

if (process.env.EVALUATE_LIVE === '1') {
  runStep('live evaluation gates', 'pnpm', ['evaluate:live'])
} else {
  console.log('\n==> live evaluation gates (skipped: set EVALUATE_LIVE=1)')
}
runStep('playwright four-screen suite', 'pnpm', ['test:e2e'])

console.log('\nRelease gate passed.')
