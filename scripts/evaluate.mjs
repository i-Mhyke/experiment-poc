import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..')

const result = spawnSync(
  'pnpm',
  [
    '--filter',
    '@experiment-memory/memory',
    'exec',
    'vitest',
    'run',
    'src/evaluation/fixture-eval.test.ts',
  ],
  {
    cwd: rootDir,
    stdio: 'inherit',
    env: process.env,
  },
)

process.exit(result.status ?? 1)
