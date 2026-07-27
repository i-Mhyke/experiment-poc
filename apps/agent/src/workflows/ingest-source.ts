import { defineAgent, defineWorkflow } from '@flue/runtime'
import { IngestSourceInputSchema } from '@experiment-memory/contracts'
import * as v from 'valibot'

export default defineWorkflow({
  agent: defineAgent(() => ({ model: 'openai/gpt-5.4-mini' })),
  input: IngestSourceInputSchema,
  output: v.object({
    status: v.literal('pending'),
  }),
  async run() {
    return { status: 'pending' as const }
  },
})
