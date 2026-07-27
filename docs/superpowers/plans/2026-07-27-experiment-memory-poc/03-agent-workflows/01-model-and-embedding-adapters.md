# Task 18: Add model and embedding adapters

**Outcome:** Workflows depend on injectable interfaces and tests never call paid APIs.

**Documentation:** [Flue models](https://flueframework.com/docs/guide/models/), [OpenAI embeddings](https://developers.openai.com/api/docs/guides/embeddings), [Create embeddings API](https://developers.openai.com/api/reference/resources/embeddings/methods/create)

**Files:** Create `apps/agent/src/services/{model-config,embedding-client}.ts` and `apps/agent/src/services/embedding-client.test.ts`.

**Architecture and code structure:** `model-config.ts` contains immutable model identifiers. `embedding-client.ts` exports the `EmbeddingClient` interface and `createOpenAIEmbeddingClient`; workflows receive the interface through dependency factories.

- [ ] Write adapter tests using a fake fetch: correct endpoint/model/dimensions, batched ordering, empty input, non-2xx, malformed vector length, and retryable 429/5xx.
- [ ] Keep Flue model strings in `ModelConfig`; default both agent roles to `openai/gpt-5.4-mini`.
- [ ] Call `/v1/embeddings` with `text-embedding-3-small`, `dimensions:1536`, and arrays of at most 64 non-empty strings.
- [ ] Validate every returned vector length and preserve input order by response index.
- [ ] Retry 429/5xx twice with bounded backoff; never retry 400/401/403.
- [ ] Inject `EmbeddingClient` into services and workflows through factories.
- [ ] Run `pnpm --filter @experiment-memory/agent test -- embedding-client.test.ts` and `pnpm --filter @experiment-memory/agent typecheck`; expect PASS.
- [ ] Commit `git commit -m "feat: add agent model adapters"`.
