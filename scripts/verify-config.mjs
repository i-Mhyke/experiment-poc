import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const SECRET_KEYS = new Set([
  'DATABASE_URL',
  'MIGRATION_DATABASE_URL',
  'OPENAI_API_KEY',
  'FLUE_INTERNAL_TOKEN',
])

export function readJsonc(path) {
  const raw = readFileSync(path, 'utf8')
  const withoutBlockComments = raw.replace(/\/\*[\s\S]*?\*\//g, '')
  const withoutLineComments = withoutBlockComments.replace(/^\s*\/\/.*$/gm, '')
  return JSON.parse(withoutLineComments)
}

export function verifyWranglerConfigs(rootDir) {
  const errors = []
  const webPath = join(rootDir, 'apps/web/wrangler.jsonc')
  const agentPath = join(rootDir, 'apps/agent/wrangler.jsonc')

  const web = readJsonc(webPath)
  const agent = readJsonc(agentPath)

  if (!web.compatibility_date) {
    errors.push('apps/web/wrangler.jsonc is missing compatibility_date')
  }
  if (!agent.compatibility_date) {
    errors.push('apps/agent/wrangler.jsonc is missing compatibility_date')
  }

  if (web.name !== 'experiment-memory-web') {
    errors.push('apps/web/wrangler.jsonc must name the Worker experiment-memory-web')
  }
  if (agent.name !== 'experiment-memory-agent') {
    errors.push('apps/agent/wrangler.jsonc must name the Worker experiment-memory-agent')
  }

  const agentBinding = (web.services ?? []).find((service) => service.binding === 'AGENT')
  if (!agentBinding) {
    errors.push('apps/web/wrangler.jsonc is missing AGENT service binding')
  } else if (agentBinding.service !== 'experiment-memory-agent') {
    errors.push('apps/web/wrangler.jsonc AGENT binding must target experiment-memory-agent')
  }

  if (agent.workers_dev !== false) {
    errors.push('apps/agent/wrangler.jsonc must set workers_dev to false')
  }

  for (const [label, config] of [
    ['apps/web/wrangler.jsonc', web],
    ['apps/agent/wrangler.jsonc', agent],
  ]) {
    const vars = config.vars ?? {}
    for (const key of Object.keys(vars)) {
      if (SECRET_KEYS.has(key)) {
        errors.push(`${label} must not place ${key} in plain vars`)
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
  }
}

export function formatVerificationResult(result) {
  if (result.ok) {
    return 'Wrangler configuration checks passed.'
  }

  return ['Wrangler configuration checks failed:', ...result.errors.map((error) => `- ${error}`)].join(
    '\n',
  )
}

const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..')

export function runVerifyConfig(cwd = rootDir) {
  const result = verifyWranglerConfigs(cwd)
  console.log(formatVerificationResult(result))
  if (!result.ok) {
    process.exit(1)
  }
}

const isMain =
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href

if (isMain) {
  runVerifyConfig()
}
