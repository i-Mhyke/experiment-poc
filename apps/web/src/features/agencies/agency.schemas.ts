import * as v from 'valibot'

export const CreateAgencyFormSchema = v.object({
  name: v.pipe(v.string(), v.trim(), v.minLength(1)),
  slug: v.pipe(
    v.string(),
    v.trim(),
    v.transform((value) => value.toLowerCase()),
    v.regex(/^[a-z0-9-]+$/),
  ),
})

export type CreateAgencyForm = v.InferOutput<typeof CreateAgencyFormSchema>
