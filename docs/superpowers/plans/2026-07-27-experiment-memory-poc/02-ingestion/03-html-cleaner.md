# Task 14: Extract article content from HTML

**Outcome:** Uploaded and fetched pages become ordered semantic blocks without losing source text.

**Documentation:** [Mozilla Readability](https://github.com/mozilla/readability), [Linkedom](https://github.com/WebReflection/linkedom)

**Files:** Create `packages/memory/src/ingestion/clean-html.ts`, `packages/memory/src/ingestion/clean-html.test.ts`, and `packages/memory/tests/fixtures/html/{article,main,body,noise,malformed}.html`.

**Architecture and code structure:** `cleanHtml(html, url?): CleanedDocument` is a pure adapter around Linkedom and Readability. It returns ordered blocks plus metadata and warnings; it performs no storage or model calls.

- [ ] Add fixtures for article success, `main` fallback, `article` fallback, `body` fallback, script noise, navigation noise, headings, lists, and malformed HTML.
- [ ] Parse with Linkedom. Clone the document for Readability because parsing mutates the DOM.
- [ ] Prefer Readability content; fall back in the order `main`, `article`, `body`.
- [ ] Remove script, style, noscript, nav, form, dialog, SVG, hidden, and `aria-hidden=true` nodes.
- [ ] Walk `h1`–`h4`, `p`, `li`, `blockquote`, `table`, and `pre` into `{kind,text,headingPath,ordinal}` blocks.
- [ ] Normalize whitespace only; preserve punctuation, units, numbers, and quotations.
- [ ] Return warnings rather than throwing when metadata is absent; throw `unsupported_content` only when no meaningful blocks remain.
- [ ] Run `pnpm --filter @experiment-memory/memory test -- clean-html.test.ts`; expect exact fixture snapshots to pass.
- [ ] Commit `git commit -m "feat: clean case study HTML"`.
