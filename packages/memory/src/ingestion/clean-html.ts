import { Readability } from '@mozilla/readability'
import { parseHTML } from 'linkedom'

export type ContentBlockKind =
  | 'heading'
  | 'paragraph'
  | 'list_item'
  | 'blockquote'
  | 'table'
  | 'pre'

export type ContentBlock = {
  kind: ContentBlockKind
  text: string
  headingPath: string[]
  ordinal: number
}

export type CleanedDocument = {
  title: string | null
  byline: string | null
  cleanedText: string
  blocks: ContentBlock[]
  warnings: string[]
}

export class UnsupportedContentError extends Error {
  readonly code = 'unsupported_content' as const

  constructor(message: string) {
    super(message)
    this.name = 'UnsupportedContentError'
  }
}

const REMOVED_SELECTOR =
  'script, style, noscript, nav, form, dialog, svg, [hidden], [aria-hidden="true"]'

const BLOCK_SELECTOR = 'h1, h2, h3, h4, p, li, blockquote, table, pre'

export function cleanHtml(html: string, url?: string): CleanedDocument {
  const { document } = parseHTML(html)
  const warnings: string[] = []

  if (url) {
    try {
      Object.defineProperty(document, 'URL', {
        configurable: true,
        value: url,
      })
    } catch {
      warnings.push('Could not assign document URL')
    }
  }

  const readabilityDocument = document.cloneNode(true) as Document
  const readability = new Readability(readabilityDocument)
  const article = readability.parse()

  let root: Element | null = null

  if (article?.content) {
    const extracted = parseHTML(
      `<!DOCTYPE html><html><body>${article.content}</body></html>`,
    ).document.body
    root = extracted
  } else {
    warnings.push('Readability could not identify article content')
    root =
      document.querySelector('main') ??
      document.querySelector('article') ??
      document.body
  }

  if (!root) {
    throw new UnsupportedContentError('No extractable content found')
  }

  removeUnwantedNodes(root)

  const title = article?.title ?? document.querySelector('title')?.textContent?.trim() ?? null
  const byline =
    article?.byline?.trim() ??
    document.querySelector('meta[name="author"]')?.getAttribute('content')?.trim() ??
    document.querySelector('.byline')?.textContent?.trim() ??
    null

  if (!title) {
    warnings.push('Document title not found')
  }

  const blocks = extractBlocks(root)
  const cleanedText = blocks.map((block) => block.text).join('\n\n').trim()

  if (blocks.length === 0 || cleanedText.length === 0) {
    throw new UnsupportedContentError('No meaningful content blocks found')
  }

  return {
    title,
    byline,
    cleanedText,
    blocks,
    warnings,
  }
}

function removeUnwantedNodes(root: ParentNode): void {
  root.querySelectorAll(REMOVED_SELECTOR).forEach((node) => {
    node.remove()
  })
}

function extractBlocks(root: ParentNode): ContentBlock[] {
  const blocks: ContentBlock[] = []
  const headingPath: string[] = []
  let ordinal = 0

  const nodes = root.querySelectorAll(BLOCK_SELECTOR)
  nodes.forEach((node) => {
    const text = normalizeBlockText(node.textContent ?? '')
    if (text.length === 0) {
      return
    }

    const tag = node.tagName.toLowerCase()
    if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') {
      const level = Number(tag.slice(1))
      headingPath.splice(level - 1)
      headingPath[level - 1] = text
      blocks.push({
        kind: 'heading',
        text,
        headingPath: [...headingPath],
        ordinal,
      })
      ordinal += 1
      return
    }

    const kind = blockKindForTag(tag)
    blocks.push({
      kind,
      text,
      headingPath: [...headingPath],
      ordinal,
    })
    ordinal += 1
  })

  return blocks
}

function blockKindForTag(tag: string): ContentBlockKind {
  switch (tag) {
    case 'li':
      return 'list_item'
    case 'blockquote':
      return 'blockquote'
    case 'table':
      return 'table'
    case 'pre':
      return 'pre'
    default:
      return 'paragraph'
  }
}

function normalizeBlockText(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}
