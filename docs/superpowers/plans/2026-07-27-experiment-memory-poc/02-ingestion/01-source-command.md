# Task 12: Create the source intake command

**Outcome:** The web server preserves source input and returns a Flue-ready source ID.

**Documentation:** [TanStack server functions](https://tanstack.com/start/latest/docs/framework/react/guide/server-functions), [Valibot variants](https://valibot.dev/api/variant/)

**Files:** Create `apps/web/src/server/sources.ts`, `apps/web/src/server/sources.test.ts`, `packages/memory/src/ingestion/source-input.ts`, and `packages/memory/src/ingestion/source-input.test.ts`.

**Architecture and code structure:** `source-input.ts` performs deterministic input normalization; `sources.ts` owns the TanStack server function and database write. It exports `createSourceCommand(input): Promise<{agencyId,sourceId,status:'received'}>`.

- [ ] Write tests for HTML default, URL input, both inputs, neither input, oversized HTML, invalid URL, and caller/source agency mismatch.
- [ ] Validate with `CreateSourceInputSchema`; normalize client/title whitespace without rewriting HTML.
- [ ] Resolve/create the client inside `withAgencyTransaction`, insert the source, and store HTML before returning.
- [ ] For URL input store the requested URL and `rawHtml: null`; never fetch in the web Worker.
- [ ] Return only IDs and status; invoke Flue in the UI task after source creation.
- [ ] Run `pnpm --filter @experiment-memory/memory test -- source-input.test.ts`, `pnpm --filter @experiment-memory/web test -- sources.test.ts`, and `pnpm --filter @experiment-memory/web typecheck`; expect PASS.
- [ ] Commit `git commit -m "feat: preserve source intake"`.
