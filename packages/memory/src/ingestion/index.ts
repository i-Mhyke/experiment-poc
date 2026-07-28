import type { SourceId } from '@experiment-memory/contracts'

import { allocatePassageIds, type IdentifiedPassageDraft } from './allocate-passage-ids'
import { cleanHtml, type CleanedDocument } from './clean-html'
import { segmentPassages } from './segment-passages'

export type PreparedSourceMetadata = {
  sourceId: SourceId
  url?: string
}

export type PreparedSource = {
  document: CleanedDocument
  passages: IdentifiedPassageDraft[]
}

export function prepareSourceForExtraction(
  html: string,
  metadata: PreparedSourceMetadata,
): PreparedSource {
  const document = cleanHtml(html, metadata.url)
  const passages = allocatePassageIds(segmentPassages(metadata.sourceId, document.blocks))

  return {
    document,
    passages,
  }
}

export { allocatePassageIds } from './allocate-passage-ids'
export type { IdentifiedPassageDraft } from './allocate-passage-ids'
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
