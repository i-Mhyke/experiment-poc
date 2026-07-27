import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

import { formatVerificationResult, verifyWranglerConfigs } from './verify-config.mjs'

const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..')

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: rootDir,
    stdio: 'inherit',
    env: process.env,
    ...options,
  })

  if (result.status !== 0) {
    process.exit(result.status ?? 1)
  }
}

const verification = verifyWranglerConfigs(rootDir)
console.log(formatVerificationResult(verification))
if (!verification.ok) {
  process.exit(1)
}

run('pnpm', ['typecheck'])
run('pnpm', ['test'])
run('pnpm', ['build'])
run('pnpm', ['--filter', '@experiment-memory/database', 'db:migrate'])
run('pnpm', ['--filter', '@experiment-memory/agent', 'deploy:dry-run'])
run('pnpm', ['--filter', '@experiment-memory/web', 'deploy:dry-run'])
run('pnpm', ['--filter', '@experiment-memory/agent', 'deploy'])
run('pnpm', ['--filter', '@experiment-memory/web', 'deploy'])

console.log('Deployment completed.')
