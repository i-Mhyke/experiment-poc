# Task 32: Add HTML-first source import

**Outcome:** A user can import a local HTML file by default or provide a live URL, then observe ingestion progress and open the resulting experiment.

**Documentation:** [MDN File API](https://developer.mozilla.org/en-US/docs/Web/API/File_API/Using_files_from_web_applications), [shadcn/ui sheet](https://ui.shadcn.com/docs/components/sheet), [Flue invoke a workflow](https://flueframework.com/docs/guide/react/#invoke-a-workflow), [Flue observe a workflow run](https://flueframework.com/docs/guide/react/#observe-a-workflow-run)

**Files:**

- Create `apps/web/src/features/experiment-memory/import-source-drawer.tsx`.
- Create `apps/web/src/features/experiment-memory/import-source-form.tsx`.
- Create `apps/web/src/features/experiment-memory/ingestion-progress.tsx`.
- Create `apps/web/src/server/sources.ts`.
- Create `apps/web/src/features/experiment-memory/import-source-drawer.test.tsx`.

**Architecture and code structure:**

```ts
type ImportMode = "html" | "url";

type CreateSourceInput =
  | { agencyId: string; kind: "html_upload"; fileName: string; html: string }
  | { agencyId: string; kind: "url"; url: string };

type CreateSourceResult = { sourceId: string };
```

The form first calls the web server function to persist the source. It then invokes Flue with only `{ agencyId, sourceId }`. The workflow reads the stored source, which makes retries deterministic and keeps raw HTML out of Flue run arguments.

- [ ] Write failing tests for HTML as the selected default, `.html` acceptance, invalid extension, empty file, file above 2 MB, invalid URL, source persistence failure, workflow failure, retry, and successful navigation.
- [ ] Read the selected file with `File.text()` and reject it before upload when size exceeds 2 MB.
- [ ] For URL mode, accept only absolute `http:` or `https:` URLs and normalize the hostname to lowercase.
- [ ] Implement `createSource` inside an agency transaction; store `source_type`, original URL or filename, raw HTML when supplied, checksum, and `agency_id`.
- [ ] Disable form changes after workflow invocation. Show stages `queued`, `fetching`, `cleaning`, `extracting`, `embedding`, `persisting`, and `complete`.
- [ ] On success, use the workflow output `experimentIds`; navigate directly when exactly one experiment was created and return to the filtered library otherwise.
- [ ] On retry, reuse the existing `sourceId` rather than inserting a duplicate source.
- [ ] Run `pnpm --filter web test -- import-source-drawer`; expect the Flue invocation payload to contain exactly `agencyId` and `sourceId`.
- [ ] Import the default HTML fixture and confirm the persisted source owns the original raw HTML before the run begins.
- [ ] Commit with `git commit -m "feat(web): add html and url source import"`.
