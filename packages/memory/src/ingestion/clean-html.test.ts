import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { cleanHtml, UnsupportedContentError } from './clean-html'

const fixtureDir = join(dirname(fileURLToPath(import.meta.url)), '../../tests/fixtures/html')

function loadFixture(name: string): string {
  return readFileSync(join(fixtureDir, `${name}.html`), 'utf8')
}

describe('cleanHtml', () => {
  it('extracts article content with metadata and ordered blocks', () => {
    const result = cleanHtml(loadFixture('article'), 'https://example.com/article')

    expect(result).toMatchSnapshot()
    expect(result.title).toBe('Checkout Lift Case Study')
    expect(result.byline).toBe('Growth Team')
    expect(result.blocks.some((block) => block.kind === 'heading')).toBe(true)
    expect(result.blocks.some((block) => block.text.includes('29%'))).toBe(true)
    expect(result.cleanedText).toContain('29% relative lift')
  })

  it('falls back to main content', () => {
    const result = cleanHtml(loadFixture('main'))
    expect(result.blocks[0]?.text).toBe('Main Content')
    expect(result.blocks.some((block) => block.kind === 'list_item')).toBe(true)
  })

  it('falls back to body content', () => {
    const result = cleanHtml(loadFixture('body'))
    expect(result.blocks.some((block) => block.kind === 'blockquote')).toBe(true)
  })

  it('removes navigation, scripts, and hidden nodes', () => {
    const result = cleanHtml(loadFixture('noise'))
    expect(result.cleanedText).toContain('Visible Article')
    expect(result.cleanedText).not.toContain('Hidden paragraph')
    expect(result.cleanedText).not.toContain('Aria hidden paragraph')
    expect(result.cleanedText).not.toContain('Home About Contact')
  })

  it('handles malformed HTML without losing meaningful text', () => {
    const result = cleanHtml(loadFixture('malformed'))
    expect(result.cleanedText).toContain('Unclosed heading still yields text')
    expect(result.blocks.some((block) => block.kind === 'table')).toBe(true)
    expect(result.blocks.some((block) => block.kind === 'pre')).toBe(true)
  })

  it('throws unsupported_content when no meaningful blocks remain', () => {
    expect(() => cleanHtml('<html><body><nav></nav><script>x</script></body></html>')).toThrow(
      UnsupportedContentError,
    )
  })
})
