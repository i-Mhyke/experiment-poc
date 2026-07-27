# Task 5: Define environment contracts

**Outcome:** Both Workers fail closed when required bindings or configuration are absent.

**Documentation:** [Cloudflare environment variables](https://developers.cloudflare.com/workers/configuration/environment-variables/), [Cloudflare secrets](https://developers.cloudflare.com/workers/configuration/secrets/), [Flue local variables](https://flueframework.com/docs/ecosystem/deploy/cloudflare/#5-add-secrets)

**Files:** Create `apps/web/src/server/env.ts`, `apps/web/src/server/env.test.ts`, `apps/agent/src/env.ts`, `apps/agent/src/env.test.ts`, and `.dev.vars.example`.

**Architecture and code structure:** `parseWebEnv(env)` validates web bindings once per request boundary; `parseAgentEnv(env)` validates agent bindings. Neither parser reads `process.env` directly.

- [ ] Write tests for missing database URL, missing/short internal token, missing OpenAI key, and application of the three approved model defaults.
- [ ] Define Valibot schemas that trim strings, require PostgreSQL URLs, and require at least 32 bytes for `FLUE_INTERNAL_TOKEN`.
- [ ] `parseWebEnv` returns `DATABASE_URL`, `FLUE_INTERNAL_TOKEN`, optional `AGENT_BASE_URL`, and service binding `AGENT`.
- [ ] `parseAgentEnv` returns `DATABASE_URL`, `OPENAI_API_KEY`, `FLUE_INTERNAL_TOKEN`, extraction/synthesis model defaults, and fixed embedding model/dimensions.
- [ ] Create `.dev.vars.example` with variable names and non-secret example values; do not create `.dev.vars`.
- [ ] Add `env.d.ts` generation to each Worker and ensure checked-in declarations contain no secrets.
- [ ] Run `pnpm --filter @experiment-memory/web test -- env.test.ts`, `pnpm --filter @experiment-memory/agent test -- env.test.ts`, and both package `typecheck` scripts; expect PASS.
- [ ] Commit `git commit -m "feat: validate worker environments"`.
