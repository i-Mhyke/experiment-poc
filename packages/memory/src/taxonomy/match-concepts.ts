import type { ConceptType } from '@experiment-memory/contracts'

import {
  CHANNEL_ALIASES,
  FUNNEL_STAGE_ALIASES,
  listAliasPhrases,
  METRIC_ALIASES,
  type CanonicalConcept,
} from './aliases'
import { normalizeEvidenceText } from '../shared'

export type MatchedConcept = {
  conceptType: ConceptType | 'funnel_stage'
  canonical: string
  phrase: string
}

export function normalizeQuestion(question: string): string {
  return question.normalize('NFKC').replace(/\s+/g, ' ').trim()
}

export function matchConcepts(question: string): MatchedConcept[] {
  const normalized = normalizeQuestion(question).toLowerCase()
  const matches: CanonicalConcept[] = []
  const occupied: boolean[] = Array.from({ length: normalized.length }, () => false)

  const aliasGroups: Array<{
    conceptType: ConceptType | 'funnel_stage'
    aliasMap: typeof METRIC_ALIASES
  }> = [
    { conceptType: 'metric', aliasMap: METRIC_ALIASES },
    { conceptType: 'funnel_stage', aliasMap: FUNNEL_STAGE_ALIASES },
    { conceptType: 'channel', aliasMap: CHANNEL_ALIASES },
  ]

  const phrases = aliasGroups.flatMap(({ conceptType, aliasMap }) =>
    listAliasPhrases(aliasMap).map((entry) => ({
      conceptType,
      canonical: entry.canonical,
      phrase: entry.phrase.toLowerCase(),
    })),
  )

  phrases.sort((left, right) => right.phrase.length - left.phrase.length)

  for (const phraseEntry of phrases) {
    let startIndex = normalized.indexOf(phraseEntry.phrase)
    while (startIndex !== -1) {
      const endIndex = startIndex + phraseEntry.phrase.length
      const overlaps = occupied.slice(startIndex, endIndex).some(Boolean)

      if (!overlaps) {
        for (let index = startIndex; index < endIndex; index += 1) {
          occupied[index] = true
        }

        matches.push({
          conceptType: phraseEntry.conceptType,
          canonical: phraseEntry.canonical,
          phrase: phraseEntry.phrase,
          start: startIndex,
          end: endIndex,
        })
      }

      startIndex = normalized.indexOf(phraseEntry.phrase, startIndex + 1)
    }
  }

  return matches
    .sort((left, right) => left.start - right.start)
    .map(({ conceptType, canonical, phrase }) => ({
      conceptType,
      canonical,
      phrase,
    }))
}

export function buildFullTextQuery(question: string): string {
  return normalizeEvidenceText(question)
}
