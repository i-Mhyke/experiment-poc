# Task 15: Segment evidence passages

**Outcome:** Clean blocks become stable 2,400–3,200-character passages with heading context.

**Documentation:** [OpenAI embedding input limits](https://developers.openai.com/api/reference/resources/embeddings/methods/create)

**Files:** Create `packages/memory/src/ingestion/segment-passages.ts` and `packages/memory/src/ingestion/segment-passages.test.ts`.

**Architecture and code structure:** `segmentPassages(sourceId, blocks): PassageDraft[]` is deterministic and pure; it consumes cleaned blocks and returns passage drafts ready for one scoped repository insert.

- [ ] Write tests for minimum/target/maximum sizes, a single oversized block, heading transitions, one-block overlap, stable ordinals, and repeatable hashes.
- [ ] Accumulate blocks until the next block would exceed 3,200 characters; do not emit below 2,400 when another block fits.
- [ ] Split only a single oversized block, preferring sentence boundaries, then whitespace.
- [ ] Carry the final prior block into the next passage only when it supplies heading or antecedent context.
- [ ] Build location as `heading-slug:passage-N`, compute SHA-256 from normalized text, and keep original block ordinals.
- [ ] Run `pnpm --filter @experiment-memory/memory test -- segment-passages.test.ts` twice and compare the stored snapshots; expect identical IDs and hashes.
- [ ] Commit `git commit -m "feat: segment source passages"`.
