import type { PassageId } from '@experiment-memory/contracts'
import { PassageIdSchema } from '@experiment-memory/contracts'
import * as v from 'valibot'

import type { PassageDraft } from './segment-passages'

export type IdentifiedPassageDraft = PassageDraft & {
  id: PassageId
}

export function allocatePassageIds(passages: PassageDraft[]): IdentifiedPassageDraft[] {
  return passages.map((passage) => ({
    ...passage,
    id: v.parse(PassageIdSchema, crypto.randomUUID()),
  }))
}
