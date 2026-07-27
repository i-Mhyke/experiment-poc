import * as v from 'valibot'

export const AskMemorySearchSchema = v.object({
  q: v.optional(v.pipe(v.string(), v.trim(), v.maxLength(1000))),
})

export type AskMemorySearch = v.InferOutput<typeof AskMemorySearchSchema>

export const EXAMPLE_QUESTIONS = [
  'Which checkout experiments improved conversion rate?',
  'What urgency tactics worked for email campaigns?',
  'Where do we lack evidence on pricing tests?',
] as const
