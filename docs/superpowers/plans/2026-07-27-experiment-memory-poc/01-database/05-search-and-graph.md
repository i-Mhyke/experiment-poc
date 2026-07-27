# Task 10: Add vector, text, and graph queries

**Outcome:** Database primitives return independently scored candidates and pattern edges.

**Documentation:** [Drizzle pgvector](https://orm.drizzle.team/docs/extensions#pg_vector), [Drizzle vector search](https://orm.drizzle.team/docs/guides/vector-similarity-search), [PostgreSQL text search](https://www.postgresql.org/docs/current/textsearch-controls.html), [PostgreSQL recursive queries](https://www.postgresql.org/docs/current/queries-with.html)

**Files:** Create `packages/database/src/repositories/{retrieval,patterns}.ts`, `packages/database/migrations/0004_search_graph.sql`, and `packages/database/tests/search-and-graph.integration.test.ts`.

**Architecture and code structure:** `retrieval.ts` owns semantic, text, structured, and graph candidate queries; `patterns.ts` owns aggregate queries. Both accept `AgencyTx` and return scored data without combining final ranks.

- [ ] Write SQL integration tests with deterministic 1,536-value fixture vectors and two agencies.
- [ ] Create GIN indexes for passage and experiment `tsvector` columns. Create HNSW cosine indexes, plus ordinary B-tree indexes on `agency_id`.
- [ ] Implement semantic similarity as `1 - cosineDistance(column, queryVector)` with an agency predicate before order/limit.
- [ ] Implement full-text ranking with `websearch_to_tsquery('english', query)` and `ts_rank_cd`.
- [ ] Create `memory_nodes` and `memory_edges` views with `agency_id` included in every branch of each `UNION ALL`.
- [ ] Implement graph expansion as explicit one- and two-hop joins on both agency and entity IDs; do not add recursive traversal in the POC.
- [ ] Implement patterns as grouped edge pairs with `count(distinct experiment_id)` and supporting experiment IDs.
- [ ] Run `pnpm --filter @experiment-memory/database test:integration -- search-and-graph.integration.test.ts`; then run the test's `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)` assertions; expect all functional cases to pass and the semantic, text, and structured plans to make their intended indexes available.
- [ ] Commit `git commit -m "feat: add hybrid search database primitives"`.
