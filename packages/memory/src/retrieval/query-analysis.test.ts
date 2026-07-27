import { describe, expect, it } from 'vitest'

import { analyzeQuery } from './query-analysis'

describe('analyzeQuery', () => {
  it('detects CAC and acquisition cost aliases case-insensitively', () => {
    const analysis = analyzeQuery('What is our CAC for new customers?')
    expect(analysis.concepts.map((concept) => concept.canonical)).toEqual(
      expect.arrayContaining(['cac', 'acquisition']),
    )
    expect(analysis.question).toBe('What is our CAC for new customers?')
  })

  it('detects AOV and order value aliases with punctuation', () => {
    const analysis = analyzeQuery('How did AOV / order value change?')
    expect(analysis.concepts.some((concept) => concept.canonical === 'aov')).toBe(true)
  })

  it('detects CVR and conversion rate phrases', () => {
    const analysis = analyzeQuery('What moved conversion rates on checkout?')
    expect(analysis.concepts.some((concept) => concept.canonical === 'cvr')).toBe(true)
    expect(analysis.concepts.some((concept) => concept.canonical === 'revenue')).toBe(true)
  })

  it('detects retention phrases without matching partial words', () => {
    const analysis = analyzeQuery('Any retention wins after repeat purchase tests?')
    expect(analysis.concepts.some((concept) => concept.canonical === 'retention')).toBe(true)
    expect(analysis.concepts.some((concept) => concept.canonical === 'revenue')).toBe(false)
  })

  it('prefers the longest exact phrase for overlapping aliases', () => {
    const analysis = analyzeQuery('customer acquisition cost trend')
    const cacMatches = analysis.concepts.filter((concept) => concept.canonical === 'cac')
    expect(cacMatches).toHaveLength(1)
    expect(cacMatches[0]?.phrase).toBe('customer acquisition cost')
  })

  it('normalizes unicode and whitespace while preserving the original question', () => {
    const analysis = analyzeQuery('  What\u00A0is\u00A0AOV?  ')
    expect(analysis.normalizedQuestion).toBe('What is AOV?')
    expect(analysis.question).toBe('  What\u00A0is\u00A0AOV?  ')
    expect(analysis.fullTextQuery.length).toBeGreaterThan(0)
    expect(analysis.tokens.has('aov')).toBe(true)
  })
})
