import { normalizeEvidenceText } from '../shared'

export type NumericValidationIssue = {
  code: 'number_not_found'
  message: string
  token: string
}

const NUMERIC_TOKEN_PATTERN =
  /(?:[$€£¥]\s*)?[-+]?\d{1,3}(?:,\d{3})*(?:\.\d+)?%?|[-+]?\d+(?:\.\d+)?%?/g

export function extractNumericTokens(text: string): string[] {
  const matches = text.match(NUMERIC_TOKEN_PATTERN) ?? []
  return [...new Set(matches.map(normalizeNumericToken).filter((token) => token.length > 0))]
}

export function normalizeNumericToken(token: string): string {
  return normalizeEvidenceText(token)
    .replace(/\s+/g, '')
    .replace(/,/g, '')
}

export function validateNumbers(
  reportedText: string,
  excerpts: string[],
): NumericValidationIssue[] {
  const tokens = extractNumericTokens(reportedText)
  if (tokens.length === 0) {
    return []
  }

  const excerptCorpus = normalizeEvidenceText(excerpts.join(' '))
    .replace(/\s+/g, '')
    .replace(/,/g, '')

  const issues: NumericValidationIssue[] = []

  for (const token of tokens) {
    if (!excerptCorpus.includes(token)) {
      issues.push({
        code: 'number_not_found',
        message: `Reported number ${token} was not found in cited evidence`,
        token,
      })
    }
  }

  return issues
}
