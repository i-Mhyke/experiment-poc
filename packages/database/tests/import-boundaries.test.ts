import { readdirSync, readFileSync } from 'node:fs'
import type { Dirent } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const packageRoot = fileURLToPath(new URL('..', import.meta.url))
const srcRoot = join(packageRoot, 'src')

const allowedClientImportPaths = new Set([
  'src/client.ts',
  'src/tenancy/with-agency-transaction.ts',
  'src/index.ts',
  'src/repositories/agencies.ts',
])

function listSourceFiles(directory: string, prefix = ''): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry: Dirent) => {
    const relativePath = join(prefix, entry.name)
    const absolutePath = join(directory, entry.name)
    if (entry.isDirectory()) {
      return listSourceFiles(absolutePath, relativePath)
    }
    if (entry.name.endsWith('.ts')) {
      return [relativePath]
    }
    return []
  })
}

describe('import boundaries', () => {
  it('restricts direct client imports to tenancy and package entry', () => {
    const violations: string[] = []

    for (const file of listSourceFiles(srcRoot)) {
      const normalized = `src/${file.replaceAll('\\', '/')}`
      if (allowedClientImportPaths.has(normalized)) {
        continue
      }

      const contents = readFileSync(join(srcRoot, file), 'utf8')
      if (contents.includes("from '../client'") || contents.includes('from "../client"')) {
        violations.push(normalized)
      }
      if (contents.includes("from './client'") || contents.includes('from "./client"')) {
        violations.push(normalized)
      }
    }

    expect(violations).toEqual([])
  })

  it('requires repositories to accept AgencyTx instead of Database', () => {
    const repositoryDir = join(srcRoot, 'repositories')
    const repositoryFiles = listSourceFiles(repositoryDir)
    const violations: string[] = []

    for (const file of repositoryFiles) {
      if (file === 'agencies.ts') {
        continue
      }

      const contents = readFileSync(join(repositoryDir, file), 'utf8')
      if (!contents.includes('AgencyTx')) {
        violations.push(`src/repositories/${file}`)
      }
    }

    expect(violations).toEqual([])
  })
})
