import * as v from 'valibot'

import type { StructuredPrompt } from '../../src/services/extraction'
import type { EmbeddingClient } from '../../src/services/embedding-client'
import { EMBEDDING_DIMENSIONS } from '../../src/services/model-config'

export function createFixtureEmbeddingClient(
  vectors?: number[][],
): EmbeddingClient & { calls: string[][] } {
  const calls: string[][] = []

  return {
    calls,
    async embed(texts: string[]) {
      calls.push(texts)
      return texts.map((_, index) =>
        vectors?.[index] ?? Array.from({ length: EMBEDDING_DIMENSIONS }, () => 0.01 * (index + 1)),
      )
    },
  }
}

export function createFixturePrompt(
  handlers: Array<(prompt: string) => unknown>,
): StructuredPrompt & { prompts: string[] } {
  const prompts: string[] = []
  let index = 0

  const promptFn = (async (text, options) => {
    prompts.push(text)
    const handler = handlers[index]
    index += 1
    if (!handler) {
      throw new Error('No fixture prompt handler configured')
    }
    const data = handler(text)
    return { data: v.parse(options.result, data) }
  }) as StructuredPrompt & { prompts: string[] }

  promptFn.prompts = prompts
  return promptFn
}
