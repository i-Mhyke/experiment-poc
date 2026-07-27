import * as v from 'valibot'

import { AgencyIdSchema } from './ids'

export const AgencySchema = v.object({
  id: AgencyIdSchema,
  name: v.pipe(v.string(), v.minLength(1)),
  slug: v.pipe(v.string(), v.minLength(1)),
  createdAt: v.string(),
  updatedAt: v.string(),
})

export type Agency = v.InferOutput<typeof AgencySchema>

export const CreateAgencyInputSchema = v.object({
  name: v.pipe(v.string(), v.minLength(1)),
  slug: v.pipe(v.string(), v.minLength(1)),
})

export type CreateAgencyInput = v.InferOutput<typeof CreateAgencyInputSchema>
