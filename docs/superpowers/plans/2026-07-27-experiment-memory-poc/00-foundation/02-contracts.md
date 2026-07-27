# Task 2: Define shared contracts

**Outcome:** All IDs, enums, workflow payloads, and page view models have one runtime-validated source.

**Documentation:** [Valibot object schemas](https://valibot.dev/api/object/), [Valibot parsing](https://valibot.dev/guides/parse-data/), [Valibot type inference](https://valibot.dev/guides/infer-types/)

**Files:** Create `packages/contracts/package.json`, `tsconfig.json`, `src/{ids,agency,source,experiment,retrieval,workflow,index}.ts`, and `tests/contracts.test.ts`.

**Architecture and code structure:** Export `AgencyIdSchema`, `SourceIdSchema`, `ExperimentIdSchema`, `IngestSourceInputSchema`, `AskMemoryInputSchema`, `AskMemoryOutputSchema`, and their inferred TypeScript types through `src/index.ts`; keep feature schemas in their named modules.

- [ ] Write tests proving UUID IDs reject arbitrary strings; source input accepts exactly one of HTML or URL; nullable experiment fields remain nullable; answer findings require experiment and passage IDs.
- [ ] Run `pnpm --filter @experiment-memory/contracts test`; expect failure because the package is absent.
- [ ] Create the package with `valibot@^1.4.2`, an export map for `"."`, and `typecheck`/`test` scripts.
- [ ] Implement IDs with branded UUID schemas:

```ts
export const AgencyIdSchema = v.pipe(v.string(), v.uuid(), v.brand('AgencyId'))
export type AgencyId = v.InferOutput<typeof AgencyIdSchema>
```

- [ ] Define literal enums for record type, evidence type, confidence, source status, relation type, funnel stage, and failure category.
- [ ] Define `CreateSourceInputSchema` as a variant on `kind`, with `html_upload` requiring `html` and `url` requiring an HTTP(S) URL. Set the HTML maximum to 2,097,152 characters.
- [ ] Define experiment candidates with explicit nullable Valibot fields, metric observations, completeness flags, confidence reasons, and evidence anchors.
- [ ] Define workflow inputs as `{agencyId, sourceId}` and `{agencyId, question}`. Do not include raw HTML in a workflow schema.
- [ ] Define answer output with `status: success | insufficient_evidence`, findings, evidence strength, and evidence gaps.
- [ ] Export only public contracts through `src/index.ts`.
- [ ] Run `pnpm --filter @experiment-memory/contracts test -- contracts.test.ts` and `pnpm --filter @experiment-memory/contracts typecheck`; expect PASS.
- [ ] Commit `git commit -m "feat: add shared memory contracts"`.
