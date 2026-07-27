import type { SourceId } from '@experiment-memory/contracts'

import {
  hashContent,
  PASSAGE_MAX_CHARS,
  PASSAGE_MIN_CHARS,
  slugifyHeading,
} from '../shared'
import type { ContentBlock } from './clean-html'

export type PassageDraft = {
  sourceId: SourceId
  ordinal: number
  headingPath: string | null
  locationLabel: string
  passageText: string
  contentHash: string
  blockOrdinals: number[]
}

type Segment = {
  text: string
  blockOrdinal: number
  headingPath: string[]
  kind: ContentBlock['kind']
}

export function segmentPassages(
  sourceId: SourceId,
  blocks: ContentBlock[],
): PassageDraft[] {
  if (blocks.length === 0) {
    return []
  }

  const segments = blocks.flatMap((block) => expandBlock(block))
  const passages: PassageDraft[] = []
  let buffer: Segment[] = []
  let bufferLength = 0

  const flush = () => {
    if (buffer.length === 0) {
      return
    }

    const passageText = joinSegments(buffer)
    const headingPath = buffer[buffer.length - 1]?.headingPath ?? []
    const slug = slugifyHeading(headingPath)
    const ordinal = passages.length
    passages.push({
      sourceId,
      ordinal,
      headingPath: headingPath.length > 0 ? headingPath.join(' > ') : null,
      locationLabel: `${slug}:passage-${ordinal + 1}`,
      passageText,
      contentHash: hashContent(passageText),
      blockOrdinals: [...new Set(buffer.map((segment) => segment.blockOrdinal))],
    })
    buffer = []
    bufferLength = 0
  }

  for (const segment of segments) {
    const separatorLength = buffer.length > 0 ? 2 : 0
    const projectedLength = bufferLength + separatorLength + segment.text.length

    if (segment.text.length > PASSAGE_MAX_CHARS) {
      if (bufferLength >= PASSAGE_MIN_CHARS) {
        flush()
      }

      const chunks = splitOversizedText(segment.text, PASSAGE_MAX_CHARS)
      for (const chunk of chunks) {
        const chunkSegment = { ...segment, text: chunk }
        const chunkProjected = bufferLength + (buffer.length > 0 ? 2 : 0) + chunk.length

        if (chunkProjected > PASSAGE_MAX_CHARS && bufferLength >= PASSAGE_MIN_CHARS) {
          flush()
        }

        buffer.push(chunkSegment)
        bufferLength = joinSegments(buffer).length

        if (bufferLength >= PASSAGE_MIN_CHARS) {
          flush()
        }
      }
      continue
    }

    if (projectedLength > PASSAGE_MAX_CHARS && bufferLength >= PASSAGE_MIN_CHARS) {
      const overlap = takeOverlapSegment(buffer)
      flush()
      if (overlap) {
        buffer = [overlap]
        bufferLength = overlap.text.length
      }
    }

    buffer.push(segment)
    bufferLength = joinSegments(buffer).length

    if (bufferLength >= PASSAGE_MAX_CHARS) {
      flush()
    }
  }

  flush()
  return passages
}

function expandBlock(block: ContentBlock): Segment[] {
  if (block.text.length <= PASSAGE_MAX_CHARS) {
    return [
      {
        text: block.text,
        blockOrdinal: block.ordinal,
        headingPath: block.headingPath,
        kind: block.kind,
      },
    ]
  }

  return splitOversizedText(block.text, PASSAGE_MAX_CHARS).map((text) => ({
    text,
    blockOrdinal: block.ordinal,
    headingPath: block.headingPath,
    kind: block.kind,
  }))
}

function splitOversizedText(text: string, maxChars: number): string[] {
  const chunks: string[] = []
  let remaining = text

  while (remaining.length > maxChars) {
    const slice = remaining.slice(0, maxChars)
    const splitAt = findSplitIndex(slice)
    const chunk = remaining.slice(0, splitAt).trim()
    if (chunk.length === 0) {
      chunks.push(remaining.slice(0, maxChars))
      remaining = remaining.slice(maxChars).trim()
      continue
    }
    chunks.push(chunk)
    remaining = remaining.slice(splitAt).trim()
  }

  if (remaining.length > 0) {
    chunks.push(remaining)
  }

  return chunks
}

function findSplitIndex(slice: string): number {
  const sentenceMatch = Math.max(
    slice.lastIndexOf('. '),
    slice.lastIndexOf('! '),
    slice.lastIndexOf('? '),
    slice.lastIndexOf('\n'),
  )
  if (sentenceMatch >= PASSAGE_MIN_CHARS / 2) {
    return sentenceMatch + 1
  }

  const whitespaceMatch = slice.lastIndexOf(' ')
  if (whitespaceMatch >= PASSAGE_MIN_CHARS / 2) {
    return whitespaceMatch
  }

  return slice.length
}

function joinSegments(segments: Segment[]): string {
  return segments.map((segment) => segment.text).join('\n\n')
}

function takeOverlapSegment(segments: Segment[]): Segment | null {
  const last = segments[segments.length - 1]
  if (!last) {
    return null
  }

  if (last.kind === 'heading') {
    return last
  }

  if (last.text.length <= 240) {
    return last
  }

  return null
}
