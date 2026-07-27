# Task 13: Implement bounded URL ingestion

**Outcome:** The agent downloads public HTML with explicit size, redirect, scheme, and timeout limits.

**Documentation:** [Cloudflare Fetch](https://developers.cloudflare.com/workers/runtime-apis/fetch/), [AbortSignal timeout](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static), [URL API](https://developer.mozilla.org/en-US/docs/Web/API/URL)

**Files:** Create `packages/memory/src/ingestion/fetch-url.ts` and `packages/memory/src/ingestion/fetch-url.test.ts`.

**Architecture and code structure:** `fetchPublicHtml(url, fetchImpl): Promise<FetchedHtml>` receives its fetch implementation, validates every redirect before requesting it, and returns a classified result with no database dependency.

- [ ] Write fixture-fetch tests for success, non-HTML response, 2 MB overflow, timeout, credentials, localhost, private literal IP, redirect loop, and redirect to a forbidden target.
- [ ] Permit only HTTP(S); reject URL credentials and ports outside 80/443.
- [ ] Request with `redirect:'manual'`; validate each location and stop after three redirects.
- [ ] Use `AbortSignal.timeout(15_000)`, read the stream incrementally, and abort after 2,097,152 bytes.
- [ ] Return requested URL, final URL, status, content type, HTML, retrieved time, and safe headers.
- [ ] Retry only classified timeout/5xx failures twice with 250 ms then 750 ms delay.
- [ ] Run `pnpm --filter @experiment-memory/memory test -- fetch-url.test.ts` and `pnpm --filter @experiment-memory/memory typecheck`; expect PASS.
- [ ] Commit `git commit -m "feat: fetch public case study HTML"`.
