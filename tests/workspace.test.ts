import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parse as parseYaml } from 'yaml'

describe('workspace manifests', () => {
  it('defines the expected package globs', () => {
    const workspace = parseYaml(
      readFileSync('pnpm-workspace.yaml', 'utf8'),
    ) as { packages: string[] }

    expect(workspace.packages).toEqual(['apps/*', 'packages/*'])
  })

  it('requires Node >=22.19.0 and exposes root scripts', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as {
      engines: { node: string }
      scripts: Record<string, string>
    }

    expect(pkg.engines.node).toBe('>=22.19.0')
    expect(pkg.scripts.dev).toBeDefined()
    expect(pkg.scripts['dev:web']).toBeDefined()
    expect(pkg.scripts['dev:agent']).toBeDefined()
    expect(pkg.scripts['db:migrate']).toBeDefined()
    expect(pkg.scripts.typecheck).toBeDefined()
    expect(pkg.scripts.test).toBeDefined()
    expect(pkg.scripts.build).toBeDefined()
    expect(pkg.scripts.check).toBeDefined()
    expect(pkg.scripts.evaluate).toBeDefined()
    expect(pkg.scripts['release:check']).toBeDefined()
  })
})
