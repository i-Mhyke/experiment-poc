import { normalizeEvidenceText } from '../shared'

export type EvidenceValidationIssue = {
  code: 'excerpt_not_found'
  message: string
  field: string
  passageId?: string
}

export function excerptOccursInPassage(
  excerpt: string,
  passageText: string,
): boolean {
  const normalizedExcerpt = normalizeEvidenceText(excerpt)
  const normalizedPassage = normalizeEvidenceText(passageText)
  return normalizedPassage.includes(normalizedExcerpt)
}

export function validateExcerpt(
  excerpt: string,
  passageText: string,
  field: string,
  passageId?: string,
): EvidenceValidationIssue[] {
  if (excerptOccursInPassage(excerpt, passageText)) {
    return []
  }

  return [
    {
      code: 'excerpt_not_found',
      message: `Evidence excerpt for ${field} was not found in cited passage`,
      field,
      ...(passageId ? { passageId } : {}),
    },
  ]
}
