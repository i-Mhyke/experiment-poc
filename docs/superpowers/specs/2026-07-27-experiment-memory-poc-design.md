# Experiment Memory POC — Technical Design

Date: 2026-07-27  
Status: Approved for implementation planning  
Target: Cloudflare Workers  
Primary data store: Neon Postgres

## 1. Purpose

The POC will prove that public CRO case studies can be converted into structured experimental knowledge, connected across cases, and queried without losing the source evidence or uncertainty behind each claim.

The system supports multiple agencies. Every agency-owned record is isolated by `agency_id`. The operator can switch agencies deliberately, but no library query, semantic search, graph traversal, answer, citation, or pattern count may mix agencies.

The POC has four screens:

1. Experiment Memory
2. Experiment Detail
3. Ask Memory
4. CRO Patterns

HTML upload is the default ingestion method. URL ingestion is also supported. Source import is a drawer on the Experiment Memory screen, not a fifth screen.

## 2. Goals

- Preserve the original HTML before AI processing.
- Extract CRO records without inventing missing experimental details.
- Separate literal extraction from normalization and interpretation.
- Link every material claim to one or more exact source passages.
- Distinguish reported, derived, and inferred information.
- Calculate experiment completeness and evidence strength.
- Support structured, full-text, semantic, and relationship-based retrieval.
- Store vectors and graph-shaped relationships in Neon Postgres.
- Produce answers that cite experiment IDs and passage IDs.
- Keep all runtime code compatible with Cloudflare Workers.
- Use the smallest architecture that preserves agency isolation and traceability.

## 3. Non-goals

- Authentication, user accounts, and per-user agency membership.
- Cross-agency comparison or benchmarking.
- Crawling an entire website.
- Automated discovery of case-study URLs.
- Neo4j or another graph database.
- A separate vector database.
- AG-UI compatibility in the first build.
- Automated publishing or external writes beyond source retrieval.
- A review-management dashboard.

The POC assumes a trusted operator who may intentionally switch between agencies. `agency_id` prevents accidental data mixing; it is not a substitute for user authorization in a future product.

## 4. Repository architecture

The repository is a pnpm workspace without Turborepo. The root scripts call package scripts through pnpm filters. Workspace packages use the `workspace:*` protocol.

```text
experiment-tool/
├── apps/
│   ├── web/
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── features/
│   │   │   ├── routes/
│   │   │   ├── server/
│   │   │   └── styles/
│   │   ├── vite.config.ts
│   │   └── wrangler.jsonc
│   └── agent/
│       ├── src/
│       │   ├── actions/
│       │   ├── agents/
│       │   ├── auth/
│       │   ├── prompts/
│       │   ├── services/
│       │   └── workflows/
│       ├── flue.config.ts
│       └── wrangler.jsonc
├── packages/
│   ├── contracts/
│   │   └── src/
│   ├── database/
│   │   ├── migrations/
│   │   └── src/
│   │       ├── repositories/
│   │       ├── schema/
│   │       └── tenancy/
│   └── memory/
│       └── src/
│           ├── evidence/
│           ├── ingestion/
│           ├── retrieval/
│           ├── scoring/
│           └── taxonomy/
├── fixtures/
│   └── case-studies/
├── docs/
│   ├── architecture/
│   ├── build-plan/
│   └── superpowers/
├── package.json
├── pnpm-workspace.yaml
└── tsconfig.base.json
```

### 4.1 Package responsibilities

`apps/web` owns the TanStack Start interface, agency selection, server-rendered page data, form handling, and the same-origin proxy to the agent Worker.

`apps/agent` owns Flue workflows, model prompts, source processing, extraction, normalization, embedding generation, retrieval orchestration, and answer synthesis.

`packages/contracts` owns Valibot schemas, branded identifiers, enums, workflow inputs, workflow outputs, and view models. It has no database or UI dependencies.

`packages/database` owns the Drizzle schema, migrations, Neon connection factory, agency-scoped transaction wrapper, repositories, vector SQL, full-text SQL, graph views, and RLS policies.

`packages/memory` owns deterministic CRO behavior: taxonomy aliases, HTML cleaning adapters, passage segmentation, experiment search-document construction, evidence validation, completeness scoring, confidence scoring, hybrid ranking, and graph-expansion rules.

Dependency direction is one way:

```text
web ─────► database ─────► contracts
 │                         ▲
 └─────────────────────────┘

agent ───► database ─────► contracts
  ├──────► memory ───────► contracts
  └───────────────────────► contracts
```

`database` and `memory` may import `contracts`. They do not import each other. The agent composes them.

## 5. Runtime architecture

The deployment contains two Workers and one Neon database.

```text
Browser
  │
  ▼
TanStack Start Worker
  ├── agency-scoped page reads ───────────────► Neon Postgres
  └── /api/flue proxy
          │ Cloudflare service binding
          ▼
      Flue Worker
        ├── workflow state ─► Durable Object SQLite
        ├── application data ─► Neon Postgres
        └── model calls ─► OpenAI
```

The web Worker receives `DATABASE_URL`. It does not receive `OPENAI_API_KEY`.

The agent Worker receives `DATABASE_URL`, `OPENAI_API_KEY`, and `FLUE_INTERNAL_TOKEN`. The initial model configuration is:

```text
EXTRACTION_MODEL=openai/gpt-5.4-mini
SYNTHESIS_MODEL=openai/gpt-5.4-mini
EMBEDDING_MODEL=text-embedding-3-small
EMBEDDING_DIMENSIONS=1536
```

Production communication from web to agent uses a Cloudflare service binding. The agent Worker has no public `workers.dev` route. Local development uses an absolute agent URL and the same internal bearer token.

The browser calls `/api/flue` on the web Worker. The proxy adds the internal token and forwards the request through the service binding. This keeps agent credentials out of browser code while preserving Flue run observation and response streaming.

AG-UI is excluded because Flue already supplies durable workflow events, an SDK, and React bindings. A Flue-to-AG-UI translation layer would add an unneeded protocol boundary to this POC.

## 6. Agency isolation

### 6.1 Trusted source of agency identity

Every application route is nested under `/agencies/$agencyId`. Server loaders and mutations parse `agencyId` with the shared `AgencyIdSchema`.

The active `agency_id` is copied from trusted route or server context into workflow input. Model output never contains authoritative tenancy fields. Insert functions stamp `agency_id` from the workflow context.

### 6.2 Database rules

Every tenant-owned table contains:

```sql
agency_id uuid NOT NULL
```

Every tenant-owned table has `UNIQUE (agency_id, id)`, even when `id` is already a UUID primary key. Every tenant-to-tenant foreign key includes `agency_id`.

Example:

```sql
FOREIGN KEY (agency_id, source_id)
REFERENCES sources (agency_id, id)
```

This prevents a relationship row for one agency from referencing a source, experiment, passage, concept, learning, query, or citation owned by another agency.

### 6.3 Row-Level Security

Migrations create a runtime database role without `BYPASSRLS`. Tenant tables enable and force Row-Level Security.

Policies compare the row with a transaction-local setting:

```sql
agency_id = nullif(current_setting('app.agency_id', true), '')::uuid
```

All runtime database access goes through:

```ts
withAgencyTransaction(agencyId, callback)
```

The wrapper starts a Neon transaction, calls `set_config('app.agency_id', agencyId, true)`, and executes the callback inside that transaction. Repository functions are not exported with an unscoped database client.

The owner or migration role is never used by the deployed Workers.

### 6.4 Query rules

- Vector queries include `WHERE agency_id = $agencyId`.
- Full-text queries include `WHERE agency_id = $agencyId`.
- Graph views include `agency_id` on every node and edge.
- Graph traversal joins on both `agency_id` and entity ID.
- Cache keys begin with `agency_id`.
- Flue workflow run inputs include `agency_id`.
- Query history and citations include `agency_id`.
- Cross-agency queries do not exist.

## 7. Data model

### 7.1 Root table

`agencies`

- `id uuid primary key`
- `name text not null`
- `slug text not null unique`
- `created_at timestamptz not null`
- `updated_at timestamptz not null`

### 7.2 Tenant tables

`clients`

- identity and `agency_id`
- canonical name, display name, industry
- unique canonical name per agency

`sources`

- identity and `agency_id`
- source kind: `html_upload` or `url`
- original URL when applicable
- title, client ID, source type
- raw HTML, cleaned text, content hash
- retrieval time and HTTP metadata
- processing status: `received`, `cleaning`, `extracting`, `normalizing`, `embedding`, `needs_embedding`, `ready`, or `failed`
- terminal error category and safe detail

`source_passages`

- identity and `agency_id`
- source ID, ordinal, heading path, location label
- exact cleaned passage text and content hash
- PostgreSQL `tsvector`
- `vector(1536)` embedding
- embedding model, dimensions, version, and timestamp

`experiments`

- identity and `agency_id`
- source ID and client ID
- record type
- problem, hypothesis, intervention, variables changed
- baseline context, duration, and sample size
- reported result
- evidence type
- completeness flags and numeric completeness score
- confidence label and confidence reasons
- record status: `ready`, `needs_review`, or `rejected`
- deterministic search document and `tsvector`
- `vector(1536)` embedding
- extraction model, prompt version, and schema version

`concepts`

- identity and `agency_id`
- concept type: problem, intervention, metric, funnel stage, channel, industry, variable, or tag
- canonical name, display name, aliases
- unique concept type and canonical name per agency

`experiment_concepts`

- identity and `agency_id`
- experiment ID and concept ID
- relation: `addresses`, `uses`, `affects`, `targets`, `belongs_to`, or `tagged_with`
- primary flag
- unique relationship per agency

`experiment_metrics`

- identity and `agency_id`
- experiment ID and metric concept ID
- primary flag and direction
- baseline value and baseline text
- result value and result text
- unit and reported change
- evidence type
- unique experiment and metric role per agency

`learnings`

- identity and `agency_id`
- text
- evidence type: reported, derived, or inferred
- confidence label

`experiment_learnings`

- identity and `agency_id`
- experiment ID and learning ID
- relation: `reports` or `generates`

`experiment_evidence`

- identity and `agency_id`
- experiment ID and passage ID
- claim field
- exact evidence excerpt
- evidence type

`ingestion_runs`

- identity and `agency_id`
- source ID and Flue run ID
- status and current stage
- model, prompt, schema, and embedding versions
- input and output counts
- error category and safe error detail
- start and finish timestamps

`memory_queries`

- identity and `agency_id`
- Flue run ID, question, detected concepts
- retrieval configuration version
- answer, overall pattern, evidence strength, and evidence gaps
- timestamps

`query_candidates`

- identity and `agency_id`
- query ID and experiment ID
- semantic, full-text, taxonomy, graph, and final scores
- rank and retrieval reason

`query_citations`

- identity and `agency_id`
- query ID, experiment ID, and passage ID
- answer finding index

### 7.3 Graph views

`memory_nodes` is a view over experiments, concepts, learnings, and source passages.

`memory_edges` is a view over `experiment_concepts`, `experiment_metrics`, `experiment_learnings`, and `experiment_evidence`.

The views expose:

- `agency_id`
- source node type and ID
- relation
- target node type and ID
- relationship metadata

Graph queries use ordinary joins for one- and two-hop traversal. Recursive CTEs are reserved for future requirements that need deeper paths.

## 8. Ingestion flow

### 8.1 Input

The import drawer defaults to HTML upload. It accepts one `.html` file up to 2 MB. The URL tab accepts one public HTTP or HTTPS URL.

The browser submits:

- `agency_id`
- client name
- source title, optional when URL metadata can supply it
- HTML text or URL

Valibot rejects inputs that contain neither HTML nor URL, both HTML and URL, unsupported schemes, invalid agency IDs, or oversized HTML.

The web Worker creates the agency-scoped `sources` row before invoking Flue. For an HTML upload, it stores `raw_html` immediately. For a URL, it stores the requested URL and leaves `raw_html` empty until the agent fetches it.

The `ingest-source` workflow input contains only:

```text
agency_id
source_id
```

Raw HTML is never copied into Flue workflow input or durable workflow events. The agent loads the source through an agency-scoped repository.

### 8.2 URL safety

The URL fetcher:

- permits only `http:` and `https:`;
- rejects credentials in the URL;
- rejects localhost and literal private-network addresses;
- applies a 15-second timeout;
- follows at most three redirects;
- validates every redirect target;
- accepts HTML content types;
- stops after 2 MB;
- records final URL, status, content type, and retrieval time.

### 8.3 Preservation and cleaning

For a URL source, the workflow writes the untouched fetched HTML to `sources.raw_html` before model processing. HTML uploads were already preserved by the web Worker before workflow invocation.

Linkedom parses the document. Mozilla Readability extracts the article. If Readability cannot identify an article, a deterministic fallback uses `main`, then `article`, then `body`. Scripts, styles, navigation, forms, and hidden elements are removed.

The cleaner produces:

- title;
- byline when present;
- cleaned text;
- ordered block list with heading paths;
- warnings.

### 8.4 Segmentation

The segmenter works on block boundaries. It targets 2,400–3,200 characters per passage, which approximates 600–800 English tokens. One prior block may overlap when context would otherwise be lost.

Passages receive stable ordinals and location labels derived from their heading path. A passage content hash prevents duplicate storage on retry.

### 8.5 Literal extraction

The `ingest-source` Flue workflow loads the stored source and sends passage batches to an extraction session. The extraction prompt requests only information explicitly present in the passages.

Each candidate includes:

- record type;
- client and industry when stated;
- problem;
- hypothesis or `null`;
- intervention;
- variables changed;
- metrics and directions;
- reported result;
- passage IDs;
- exact evidence excerpts.

The workflow validates output with Valibot. Invalid output may be retried once with schema issues. A second invalid result terminates the source as `failed` with category `invalid_output`.

### 8.6 Normalization and interpretation

A separate session receives validated extraction candidates, never raw unrelated page content.

It:

- maps phrases to CRO taxonomy concepts;
- classifies primary and secondary funnel stages;
- assigns evidence type;
- produces derived or inferred learning text when supported;
- leaves unknown values `null`.

Taxonomy aliases in code make straightforward mappings before the model is asked to resolve ambiguous language.

### 8.7 Deterministic validation

Code verifies:

- every passage belongs to the source and agency;
- every evidence excerpt occurs in the cited passage after whitespace normalization;
- every reported number occurs in cited evidence;
- record type and evidence type are valid;
- intervention exists for experiment and intervention records;
- overlapping passage batches did not create duplicates;
- source, client, concepts, records, and relationships share `agency_id`.

Invalid candidates are stored as `needs_review` or rejected with a reason. They do not appear in the default library.

### 8.8 Scoring

Completeness checks seven fields:

1. hypothesis
2. intervention
3. baseline metric
4. result metric
5. duration
6. sample size
7. learning

The score is the number present out of seven.

Confidence is a deterministic label:

- High: direct evidence, clear intervention, quantitative outcome, and at least five completeness fields.
- Medium: direct evidence with a clear intervention and outcome, but incomplete method details.
- Low: qualitative outcome, limited experimental context, or a learning that is primarily inferred.

The stored confidence reasons list the rules that fired.

### 8.9 Embedding generation

The workflow constructs embeddings with OpenAI `text-embedding-3-small` at 1,536 dimensions.

It embeds:

- each source passage;
- each ready or needs-review experiment search document.

Inputs are batched by count and payload size. Each row stores the embedding model, dimensions, embedding version, embedded timestamp, and content hash.

An embedding failure does not delete extracted records. The source becomes `needs_embedding`, and a retry operation embeds only stale or missing rows.

## 9. Retrieval

### 9.1 Query preparation

The `ask-memory` workflow validates `agency_id` and question, then:

1. applies deterministic taxonomy aliases;
2. creates the question embedding;
3. performs structured, full-text, and vector retrieval within the agency;
4. expands results through graph relationships;
5. merges and ranks candidates;
6. constructs an evidence packet;
7. asks the synthesis session to answer from that packet.

### 9.2 Retrieval lanes

Structured retrieval matches client, record type, metric, funnel stage, intervention, channel, industry, and confidence.

Full-text retrieval searches experiment search documents and source passages with PostgreSQL `websearch_to_tsquery` and `ts_rank_cd`.

Semantic retrieval uses cosine similarity:

```text
semantic similarity = 1 - cosine distance
```

Graph expansion follows agency-scoped relationships from matched concepts to experiments, then to interventions, metrics, funnel stages, learnings, and evidence.

### 9.3 Ranking

The initial final score is:

```text
0.50 × semantic score
+ 0.30 × normalized full-text score
+ 0.20 × taxonomy and graph score
```

Confidence and completeness are tie-breakers, not relevance inputs.

The workflow retains the top 12 experiment candidates, then constructs an evidence packet containing at most eight experiments and twelve passages after deduplication.

Every retained candidate is written to `query_candidates` with component scores and retrieval reasons.

### 9.4 Answer contract

The synthesis session receives only the question and evidence packet. Its Valibot output contains:

- summary;
- findings;
- overall pattern;
- evidence strength;
- evidence gaps.

Each finding includes experiment IDs, passage IDs, and evidence type. Code rejects IDs that were not present in the packet. Unsupported answers return `insufficient_evidence`.

## 10. Screen design

### 10.1 Shared shell

The application uses an editorial evidence-room visual direction: warm paper background, dark ink, restrained rules, and one signal color. Reported, derived, and inferred content remain visually distinct without relying on color alone.

The header contains:

- active agency name;
- agency switcher;
- create-agency dialog;
- primary navigation.

Changing the agency navigates to the same screen under the selected `agencyId`.

### 10.2 Experiment Memory

Route:

```text
/agencies/$agencyId/experiments
```

The page displays client, record type, problem, intervention, metric, outcome, confidence, and completeness.

URL search parameters hold search text and filters. The server loader validates them and calls an agency-scoped repository.

Filters:

- client;
- industry;
- record type;
- funnel stage;
- metric;
- intervention;
- confidence.

The Import Source drawer contains the default HTML tab and secondary URL tab. It invokes `ingest-source`, observes the Flue run, and shows safe stage labels. Successful imports refresh the library.

### 10.3 Experiment Detail

Route:

```text
/agencies/$agencyId/experiments/$experimentId
```

The page displays the problem, hypothesis, intervention, variables, metrics, reported result, learnings, confidence reasons, completeness fields, and missing context.

Evidence cards show exact passages and link to the public source URL. Claim labels distinguish reported, derived, and inferred content.

Related experiments combine shared concepts and semantic similarity. Each result states why it is related.

### 10.4 Ask Memory

Route:

```text
/agencies/$agencyId/ask
```

The page offers suggested questions and a question composer.

The web proxy invokes `ask-memory` and observes its run. The interface shows:

- understanding the question;
- searching experiments;
- following relationships;
- checking evidence;
- preparing the answer.

It does not expose private reasoning.

The final view displays findings, overall pattern, evidence strength, evidence gaps, and clickable citations. A citation opens the experiment detail route with a passage fragment identifier.

### 10.5 CRO Patterns

Route:

```text
/agencies/$agencyId/patterns
```

The page derives counts from graph relationships:

- problem to intervention;
- funnel stage to metric;
- intervention to learning;
- metric to evidence strength;
- client or industry to repeated concept.

Counts come from SQL. An optional model-written explanation can summarize selected rows but cannot change counts or supporting record IDs.

Clicking a relationship opens a filtered experiment list or evidence drawer.

## 11. Failure handling

Stable categories:

- `invalid_input`
- `source_unavailable`
- `source_too_large`
- `unsupported_content`
- `invalid_output`
- `evidence_mismatch`
- `embedding_failed`
- `database_failed`
- `agency_scope_violation`
- `insufficient_evidence`
- `workflow_interrupted`
- `unknown`

Every terminal workflow result has a category, safe message, retryable flag, and run ID. Raw provider errors remain in server logs with secrets removed.

Retries are bounded:

- URL fetch: two retries for transient network failures.
- model schema repair: one retry.
- embedding request: two retries with backoff.
- database transaction: one retry only for classified transient connection failures.

Agency scope violations are never retried.

## 12. Testing and evaluation

### 12.1 Unit tests

Vitest covers:

- Valibot contracts;
- URL validation;
- HTML cleaning fallbacks;
- passage segmentation;
- taxonomy aliases;
- evidence excerpt matching;
- numeric evidence matching;
- completeness and confidence;
- search-document construction;
- hybrid ranking;
- graph expansion;
- answer citation validation.

### 12.2 Database integration tests

A dedicated Neon test branch validates:

- migrations;
- vector extension and cosine queries;
- full-text indexes;
- composite foreign keys;
- RLS default deny;
- scoped select, insert, update, and delete;
- cross-agency relationship rejection;
- graph views;
- transaction-local agency context.

Every repository suite creates two agencies with overlapping client names, concepts, passage text, and embeddings. Results must remain isolated.

### 12.3 Workflow tests

Flue workflows use fixture model and embedding adapters to test:

- successful HTML ingestion;
- successful URL ingestion;
- no-record source;
- invalid model output;
- evidence mismatch;
- embedding recovery;
- insufficient-evidence answer;
- valid cited answer;
- agency mismatch rejection.

### 12.4 Browser tests

Playwright covers:

- create and switch agency;
- import HTML;
- import URL with a fixture server;
- filter library;
- open detail evidence;
- ask a suggested question;
- follow a citation;
- drill from pattern to experiments;
- verify one agency never renders another agency's fixtures.

### 12.5 Manual evaluation

Before demonstration, manually review at least 20 extracted records for extraction accuracy, metric accuracy, evidence type, source grounding, taxonomy, and retrieval relevance. Measurements are reported as observed values; no target pass rate is invented before the sample exists.

## 13. Deployment

The web Worker uses the official TanStack Start Cloudflare Vite plugin and its own `wrangler.jsonc`.

The agent Worker uses `flue build --target cloudflare`. Deployment uses the generated Wrangler configuration. Its Durable Object migration introduces `FlueRegistry` and generated workflow classes with `new_sqlite_classes`.

Deployment order:

1. provision Neon and apply migrations with the migration role;
2. deploy the agent Worker;
3. configure the web Worker service binding to the agent Worker;
4. deploy the web Worker;
5. run health, agency-isolation, ingestion, retrieval, and citation smoke tests.

Required production secrets:

- web: `DATABASE_URL`, `FLUE_INTERNAL_TOKEN`
- agent: `DATABASE_URL`, `OPENAI_API_KEY`, `FLUE_INTERNAL_TOKEN`

Non-secret configuration includes extraction model, synthesis model, embedding model, prompt versions, schema version, and retrieval configuration version.

## 14. Acceptance criteria

- HTML upload and URL ingestion both produce preserved source records.
- Every tenant-owned row has a non-null `agency_id`.
- Composite foreign keys reject cross-agency relationships.
- RLS rejects unscoped access and filters rows to the active agency.
- The model cannot choose or change `agency_id`.
- Every displayed claim links to an exact passage.
- Reported numbers occur in the cited evidence.
- Missing fields remain null and appear in completeness output.
- Embeddings exist for ready passages and experiments.
- Hybrid retrieval returns structured, lexical, semantic, and graph-derived candidates.
- Ask Memory rejects citations outside its evidence packet.
- All four screens operate within an agency-scoped route.
- Pattern counts resolve to supporting experiments.
- Cloudflare dry-run builds pass for both Workers.
- Two-agency browser and database tests show no mixed records.

## 15. Primary documentation

- pnpm workspaces: https://pnpm.io/workspaces
- TanStack Start Cloudflare hosting: https://tanstack.com/start/latest/docs/framework/react/guide/hosting
- TanStack Start Cloudflare example: https://tanstack.com/start/latest/docs/framework/react/examples/start-basic-cloudflare
- Cloudflare service bindings: https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/
- Flue Cloudflare deployment: https://flueframework.com/docs/ecosystem/deploy/cloudflare/
- Flue project layout: https://flueframework.com/docs/guide/project-layout/
- Flue workflows: https://flueframework.com/docs/guide/workflows/
- Flue routing: https://flueframework.com/docs/guide/routing/
- Flue React integration: https://flueframework.com/docs/guide/react/
- Neon serverless driver: https://neon.com/docs/serverless/serverless-driver
- Drizzle with Neon: https://orm.drizzle.team/docs/connect-neon
- Drizzle PostgreSQL extensions: https://orm.drizzle.team/docs/extensions
- Drizzle vector search: https://orm.drizzle.team/docs/guides/vector-similarity-search
- Neon vector concepts: https://neon.com/docs/ai/ai-concepts
- PostgreSQL Row-Level Security: https://www.postgresql.org/docs/current/ddl-rowsecurity.html
- PostgreSQL runtime settings: https://www.postgresql.org/docs/current/config-setting.html
- OpenAI embeddings: https://developers.openai.com/api/docs/guides/embeddings
- Valibot parsing: https://valibot.dev/guides/parse-data/
- Mozilla Readability: https://github.com/mozilla/readability
- Linkedom: https://github.com/WebReflection/linkedom
- AgentCN Flue Company Knowledge recipe: https://www.agentcn.run/docs/agents/flue/company-knowledge
- AG-UI architecture, evaluated but deferred: https://docs.ag-ui.com/concepts/architecture
