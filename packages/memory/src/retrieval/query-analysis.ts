import {
  buildFullTextQuery,
  matchConcepts,
  normalizeQuestion,
  type MatchedConcept,
} from '../taxonomy/match-concepts'

export type QueryAnalysis = {
  question: string
  normalizedQuestion: string
  concepts: MatchedConcept[]
  tokens: Set<string>
  fullTextQuery: string
}

export function tokenizeQuestion(normalizedQuestion: string): Set<string> {
  const tokens = normalizedQuestion
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 0)

  return new Set(tokens)
}

export function analyzeQuery(question: string): QueryAnalysis {
  const normalizedQuestion = normalizeQuestion(question)
  const concepts = matchConcepts(question)
  const fullTextQuery = buildFullTextQuery(question)
  const tokens = tokenizeQuestion(normalizedQuestion)

  return {
    question,
    normalizedQuestion,
    concepts,
    tokens,
    fullTextQuery,
  }
}
