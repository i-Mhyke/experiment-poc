import { createHash } from 'node:crypto'

export const MAX_HTML_BYTES = 2_097_152
export const FETCH_TIMEOUT_MS = 15_000
export const MAX_REDIRECTS = 3
export const RETRY_DELAYS_MS = [250, 750] as const

export const PASSAGE_MIN_CHARS = 2_400
export const PASSAGE_MAX_CHARS = 3_200

export function normalizeWhitespace(value: string): string {
  return value.trim().replace(/\s+/g, ' ')
}

export function normalizeEvidenceText(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

export function hashContent(text: string): string {
  const normalized = normalizeEvidenceText(text)
  return createHash('sha256').update(normalized, 'utf8').digest('hex')
}

export function slugifyHeading(path: string[]): string {
  const label = path[path.length - 1] ?? 'content'
  const slug = label
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')

  return slug.length > 0 ? slug.slice(0, 80) : 'content'
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}
