import type { SourceId } from '@experiment-memory/contracts'

import { cleanHtml, type CleanedDocument } from './clean-html'
import { segmentPassages, type PassageDraft } from './segment-passages'

export type PreparedSourceMetadata = {
  sourceId: SourceId
  url?: string
}

export type PreparedSource = {
  document: CleanedDocument
  passages: PassageDraft[]
}

export function prepareSourceForExtraction(
  html: string,
  metadata: PreparedSourceMetadata,
): PreparedSource {
  const document = cleanHtml(html, metadata.url)
  const passages = segmentPassages(metadata.sourceId, document.blocks)

  return {
    document,
    passages,
  }
}

export { cleanHtml, UnsupportedContentError } from './clean-html'
export { segmentPassages } from './segment-passages'
export type { CleanedDocument, ContentBlock, ContentBlockKind } from './clean-html'
export type { PassageDraft } from './segment-passages'
export { fetchPublicHtml, FetchUrlError } from './fetch-url'
export type { FetchedHtml, FetchImplementation } from './fetch-url'
export {
  assertAgencyScope,
  normalizeCreateSourceRequest,
  SourceInputError,
} from './source-input'
