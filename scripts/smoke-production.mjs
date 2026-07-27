import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = fileURLToPath(new URL('..', import.meta.url))
const outputDir = join(rootDir, 'artifacts/smoke')

function fail(message) {
  console.error(message)
  process.exit(1)
}

const baseUrl = process.env.SMOKE_BASE_URL
const setupToken = process.env.SMOKE_SETUP_TOKEN

if (!baseUrl) {
  fail('SMOKE_BASE_URL is required')
}
if (!setupToken) {
  fail('SMOKE_SETUP_TOKEN is required')
}

let parsed
try {
  parsed = new URL(baseUrl)
} catch {
  fail('SMOKE_BASE_URL must be a valid URL')
}

if (['localhost', '127.0.0.1', '0.0.0.0'].includes(parsed.hostname)) {
  fail('SMOKE_BASE_URL must not target localhost')
}

mkdirSync(outputDir, { recursive: true })

const startedAt = new Date().toISOString()
const result = spawnSync(
  'pnpm',
  ['--filter', '@experiment-memory/web', 'exec', 'playwright', 'test', 'e2e/production-smoke.spec.ts'],
  {
    cwd: rootDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      SMOKE_BASE_URL: baseUrl,
      SMOKE_SETUP_TOKEN: setupToken,
    },
  },
)

const report = {
  startedAt,
  finishedAt: new Date().toISOString(),
  baseUrl,
  exitCode: result.status ?? 1,
  status: result.status === 0 ? 'passed' : 'failed',
}

writeFileSync(join(outputDir, `smoke-${Date.now()}.json`), JSON.stringify(report, null, 2))

if (result.status !== 0) {
  process.exit(result.status ?? 1)
}

console.log(`Smoke report written to ${outputDir}`)
