import { describe, expect, it } from 'vitest'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'

import { verifyWranglerConfigs } from './verify-config.mjs'

function writeConfig(rootDir, relativePath, config) {
  const fullPath = join(rootDir, relativePath)
  mkdirSync(dirname(fullPath), { recursive: true })
  writeFileSync(fullPath, JSON.stringify(config, null, 2))
}

describe('verify-config.mjs', () => {
  it('flags a missing AGENT binding', () => {
    const rootDir = mkdtempSync(join(tmpdir(), 'verify-config-'))
    writeConfig(rootDir, 'apps/web/wrangler.jsonc', {
      name: 'experiment-memory-web',
      compatibility_date: '2026-06-01',
      services: [],
    })
    writeConfig(rootDir, 'apps/agent/wrangler.jsonc', {
      name: 'experiment-memory-agent',
      compatibility_date: '2026-06-01',
      workers_dev: false,
    })

    const result = verifyWranglerConfigs(rootDir)
    expect(result.ok).toBe(false)
    expect(result.errors.join('\n')).toContain('missing AGENT service binding')
  })

  it('flags a public agent workers.dev route and secrets in vars', () => {
    const rootDir = mkdtempSync(join(tmpdir(), 'verify-config-'))
    writeConfig(rootDir, 'apps/web/wrangler.jsonc', {
      name: 'experiment-memory-web',
      compatibility_date: '2026-06-01',
      services: [{ binding: 'AGENT', service: 'experiment-memory-agent' }],
      vars: { DATABASE_URL: 'postgresql://secret' },
    })
    writeConfig(rootDir, 'apps/agent/wrangler.jsonc', {
      name: 'experiment-memory-agent',
      compatibility_date: '2026-06-01',
      workers_dev: true,
      vars: { OPENAI_API_KEY: 'sk-secret' },
    })

    const result = verifyWranglerConfigs(rootDir)
    expect(result.ok).toBe(false)
    expect(result.errors.join('\n')).toContain('workers_dev to false')
    expect(result.errors.join('\n')).toContain('DATABASE_URL')
    expect(result.errors.join('\n')).toContain('OPENAI_API_KEY')
  })

  it('accepts a valid production-shaped configuration', () => {
    const rootDir = mkdtempSync(join(tmpdir(), 'verify-config-'))
    writeConfig(rootDir, 'apps/web/wrangler.jsonc', {
      name: 'experiment-memory-web',
      compatibility_date: '2026-06-01',
      services: [{ binding: 'AGENT', service: 'experiment-memory-agent' }],
      vars: { EXTRACTION_MODEL: 'openai/gpt-5.4-mini' },
    })
    writeConfig(rootDir, 'apps/agent/wrangler.jsonc', {
      name: 'experiment-memory-agent',
      compatibility_date: '2026-06-01',
      workers_dev: false,
      vars: { SYNTHESIS_MODEL: 'openai/gpt-5.4-mini' },
    })

    const result = verifyWranglerConfigs(rootDir)
    expect(result.ok).toBe(true)
  })
})
