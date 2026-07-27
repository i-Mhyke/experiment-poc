# Experiment Memory POC Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a four-screen, multi-agency CRO experiment-memory POC that ingests HTML or public URLs, preserves evidence, extracts structured records with Flue, stores graph relationships and OpenAI embeddings in Neon, and produces agency-isolated answers.

**Architecture:** A pnpm workspace contains a TanStack Start Cloudflare Worker, a Flue Cloudflare Worker, and three shared packages. Neon Postgres stores application data, full-text indexes, pgvector embeddings, and graph-shaped relationships; Flue Durable Objects store workflow execution history only. Every tenant-owned row and relationship carries `agency_id`, and PostgreSQL RLS provides default-deny isolation.

**Tech Stack:** Node 22.22.3, pnpm 11.9.0, TypeScript, TanStack Start, React, Flue, Cloudflare Workers, Neon Postgres, Drizzle ORM, Valibot, OpenAI `text-embedding-3-small`, pgvector, Linkedom, Mozilla Readability, Vitest, and Playwright.

## Global Constraints

- Node must be `>=22.19.0`; use the workspace's local Node 22.22.3 during implementation.
- Use pnpm workspaces and `workspace:*` for internal dependencies; do not add Turborepo.
- Every agency-owned table, junction row, embedding row, run row, query row, and citation row has `agency_id uuid NOT NULL`.
- Every agency-owned table has `UNIQUE (agency_id, id)`.
- Every tenant-to-tenant foreign key includes `agency_id`.
- All runtime database calls execute inside `withAgencyTransaction(agencyId, callback)`.
- Deployed Workers use a runtime database role without `BYPASSRLS`; migrations use a separate owner role.
- Model output never supplies authoritative `agency_id`; code stamps it from validated workflow input.
- HTML is the default import method; URL import is secondary.
- Raw HTML is saved before AI processing and is not included in Flue workflow input.
- Literal extraction and interpretation are separate model turns.
- Unknown extraction fields remain `null`.
- Reported numbers must occur in cited evidence.
- Use OpenAI `text-embedding-3-small` at 1,536 dimensions.
- Retrieval weights are 0.50 semantic, 0.30 full text, and 0.20 taxonomy plus graph.
- Confidence and completeness are tie-breakers, not relevance inputs.
- AG-UI, a separate vector database, Neo4j, authentication, and cross-agency analytics are out of scope.
- Each task follows test-first development and ends with the stated focused tests plus a conventional commit.
- Do not modify unrelated `.DS_Store` files already present in the workspace.

---

## Required environment

| Variable | Web | Agent | Test/Migration |
|---|---:|---:|---:|
| `DATABASE_URL` | yes | yes | no |
| `MIGRATION_DATABASE_URL` | no | no | yes |
| `TEST_DATABASE_URL` | no | no | yes |
| `OPENAI_API_KEY` | no | yes | no |
| `FLUE_INTERNAL_TOKEN` | yes | yes | no |
| `AGENT_BASE_URL` | local only | no | no |
| `EXTRACTION_MODEL` | no | yes | no |
| `SYNTHESIS_MODEL` | no | yes | no |
| `EMBEDDING_MODEL` | no | yes | no |

Defaults:

```text
EXTRACTION_MODEL=openai/gpt-5.4-mini
SYNTHESIS_MODEL=openai/gpt-5.4-mini
EMBEDDING_MODEL=text-embedding-3-small
```

## Implementation order

1. `00-foundation/01-workspace.md`
2. `00-foundation/02-contracts.md`
3. `00-foundation/03-web-worker.md`
4. `00-foundation/04-agent-worker.md`
5. `00-foundation/05-environment.md`
6. `01-database/01-schema.md`
7. `01-database/02-migrations-and-rls.md`
8. `01-database/03-agency-transactions.md`
9. `01-database/04-repositories.md`
10. `01-database/05-search-and-graph.md`
11. `01-database/06-database-tests.md`
12. `02-ingestion/01-source-command.md`
13. `02-ingestion/02-url-fetcher.md`
14. `02-ingestion/03-html-cleaner.md`
15. `02-ingestion/04-passage-segmenter.md`
16. `02-ingestion/05-evidence-and-scoring.md`
17. `02-ingestion/06-ingestion-tests.md`
18. `03-agent-workflows/01-model-and-embedding-adapters.md`
19. `03-agent-workflows/02-ingest-workflow.md`
20. `03-agent-workflows/03-normalize-and-persist.md`
21. `03-agent-workflows/04-reembedding.md`
22. `03-agent-workflows/05-workflow-tests.md`
23. `04-retrieval/01-query-analysis.md`
24. `04-retrieval/02-hybrid-search.md`
25. `04-retrieval/03-graph-expansion.md`
26. `04-retrieval/04-answer-workflow.md`
27. `04-retrieval/05-retrieval-tests.md`
28. `05-pages/shared-shell/01-agency-shell.md`
29. `05-pages/shared-shell/02-agent-proxy.md`
30. `05-pages/experiment-memory/01-route-and-loader.md`
31. `05-pages/experiment-memory/02-library-interface.md`
32. `05-pages/experiment-memory/03-import-drawer.md`
33. `05-pages/experiment-memory/04-page-tests.md`
34. `05-pages/experiment-detail/01-route-and-loader.md`
35. `05-pages/experiment-detail/02-evidence-and-related.md`
36. `05-pages/experiment-detail/03-page-tests.md`
37. `05-pages/ask-memory/01-route-and-workflow.md`
38. `05-pages/ask-memory/02-answer-interface.md`
39. `05-pages/ask-memory/03-page-tests.md`
40. `05-pages/cro-patterns/01-route-and-queries.md`
41. `05-pages/cro-patterns/02-pattern-interface.md`
42. `05-pages/cro-patterns/03-page-tests.md`
43. `06-deployment/01-local-development.md`
44. `06-deployment/02-cloudflare-deployment.md`
45. `06-deployment/03-production-smoke-tests.md`
46. `07-validation/01-evaluation-fixtures.md`
47. `07-validation/02-release-gate.md`

## Final repository map

```text
apps/web/src/
├── features/
│   ├── agencies/
│   ├── ask-memory/
│   ├── cro-patterns/
│   ├── experiment-detail/
│   └── experiment-memory/
├── lib/flue-client.tsx
├── routes/
│   ├── __root.tsx
│   ├── api.flue.$.ts
│   ├── agencies.$agencyId.tsx
│   ├── agencies.$agencyId.ask.tsx
│   ├── agencies.$agencyId.memory.tsx
│   ├── agencies.$agencyId.memory.$experimentId.tsx
│   └── agencies.$agencyId.patterns.tsx
├── server/
│   ├── agencies.ts
│   ├── agent-proxy.ts
│   ├── experiment-detail.ts
│   ├── experiment-evidence.ts
│   ├── experiments.ts
│   ├── patterns.ts
│   └── sources.ts
└── styles/app.css

apps/agent/src/
├── app.ts
├── auth/internal.ts
├── prompts/
│   ├── extract-cro.md
│   ├── normalize-cro.md
│   └── synthesize-answer.md
├── services/
│   ├── embedding-client.ts
│   ├── extraction.ts
│   ├── normalization.ts
│   └── persistence.ts
└── workflows/
    ├── ingest-source.ts
    ├── reembed-source.ts
    └── ask-memory.ts

packages/contracts/src/
├── ids.ts
├── agency.ts
├── source.ts
├── experiment.ts
├── workflow.ts
├── retrieval.ts
└── index.ts

packages/database/src/
├── client.ts
├── schema/
│   ├── agencies.ts
│   ├── sources.ts
│   ├── experiments.ts
│   ├── graph.ts
│   └── queries.ts
├── tenancy/with-agency-transaction.ts
├── repositories/
│   ├── agencies.ts
│   ├── sources.ts
│   ├── experiments.ts
│   ├── ingestion-runs.ts
│   ├── retrieval.ts
│   └── patterns.ts
└── index.ts

packages/memory/src/
├── ingestion/
│   ├── fetch-url.ts
│   ├── clean-html.ts
│   └── segment-passages.ts
├── evidence/
│   ├── validate-excerpt.ts
│   └── validate-numbers.ts
├── scoring/
│   ├── completeness.ts
│   └── confidence.ts
├── taxonomy/
│   ├── aliases.ts
│   └── match-concepts.ts
├── retrieval/
│   ├── build-search-document.ts
│   ├── rank-candidates.ts
│   └── expand-graph.ts
├── evaluation/evaluate.ts
└── index.ts
```

## Primary architecture references

- [Approved design](../../specs/2026-07-27-experiment-memory-poc-design.md)
- [pnpm workspaces](https://pnpm.io/workspaces)
- [TanStack Start Cloudflare hosting](https://tanstack.com/start/latest/docs/framework/react/guide/hosting)
- [Cloudflare service bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/)
- [Flue Cloudflare deployment](https://flueframework.com/docs/ecosystem/deploy/cloudflare/)
- [Neon serverless driver](https://neon.com/docs/serverless/serverless-driver)
- [Drizzle with Neon](https://orm.drizzle.team/docs/connect-neon)
- [PostgreSQL Row-Level Security](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
- [OpenAI embeddings](https://developers.openai.com/api/docs/guides/embeddings)
