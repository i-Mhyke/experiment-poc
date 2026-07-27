import type { ConceptType, FunnelStage } from '@experiment-memory/contracts'

export type TaxonomyAliasMap = Readonly<Record<string, readonly string[]>>

export const METRIC_ALIASES: TaxonomyAliasMap = {
  cac: ['cac', 'customer acquisition cost', 'acquisition cost'],
  aov: ['aov', 'average order value', 'order value'],
  cvr: ['cvr', 'conversion rate', 'conversion rates'],
  revenue: ['revenue', 'sales'],
} as const

export const FUNNEL_STAGE_ALIASES: TaxonomyAliasMap = {
  awareness: ['awareness', 'brand awareness'],
  acquisition: ['acquisition', 'new customer', 'new customers', 'signup', 'sign up'],
  activation: ['activation', 'onboarding', 'first purchase'],
  revenue: ['revenue', 'checkout', 'purchase'],
  retention: ['retention', 'repeat purchase', 'churn'],
  referral: ['referral', 'refer a friend'],
} as const

export const CHANNEL_ALIASES: TaxonomyAliasMap = {
  email: ['email', 'newsletter'],
  paid_search: ['paid search', 'ppc', 'google ads'],
  organic_search: ['organic search', 'seo'],
  social: ['social', 'facebook', 'instagram'],
} as const

export type CanonicalConcept = {
  conceptType: ConceptType | 'funnel_stage'
  canonical: string
  phrase: string
  start: number
  end: number
}

export const TAXONOMY_ALIASES = {
  metric: METRIC_ALIASES,
  funnel_stage: FUNNEL_STAGE_ALIASES,
  channel: CHANNEL_ALIASES,
} as const

export function listAliasPhrases(
  aliasMap: TaxonomyAliasMap,
): Array<{ canonical: string; phrase: string }> {
  const phrases: Array<{ canonical: string; phrase: string }> = []

  for (const [canonical, aliases] of Object.entries(aliasMap)) {
    for (const phrase of aliases) {
      phrases.push({ canonical, phrase })
    }
  }

  return phrases.sort((left, right) => right.phrase.length - left.phrase.length)
}

export function funnelStageFromCanonical(canonical: string): FunnelStage | null {
  const stages: FunnelStage[] = [
    'awareness',
    'acquisition',
    'activation',
    'revenue',
    'retention',
    'referral',
  ]

  return stages.includes(canonical as FunnelStage)
    ? (canonical as FunnelStage)
    : null
}
