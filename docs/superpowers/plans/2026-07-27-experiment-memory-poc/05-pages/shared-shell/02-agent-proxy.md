# Task 29: Add the protected web-to-agent proxy

**Outcome:** The browser can start and observe approved Flue workflows through same-origin web routes without learning the internal service token or the agent Worker address.

**Documentation:** [TanStack Start server routes](https://tanstack.com/start/latest/docs/framework/react/guide/server-routes), [Cloudflare service bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/), [Flue React integration](https://flueframework.com/docs/guide/react/), [Flue workflow runs](https://flueframework.com/docs/guide/workflows/)

**Files:**

- Create `apps/web/src/routes/api.flue.$.ts`.
- Create `apps/web/src/server/agent-proxy.ts`.
- Create `apps/web/src/lib/flue-client.tsx`.
- Create `apps/web/src/server/agent-proxy.test.ts`.

**Architecture and code structure:**

```ts
type AgentBinding = Fetcher;

const allowedPaths = [
  /^\/workflows\/ingest-source(?:\/.*)?$/,
  /^\/workflows\/reembed-source(?:\/.*)?$/,
  /^\/workflows\/ask-memory(?:\/.*)?$/,
  /^\/runs\/[A-Za-z0-9_-]+$/,
];

export function proxyAgentRequest(
  request: Request,
  env: { AGENT: AgentBinding; FLUE_INTERNAL_TOKEN: string },
): Promise<Response>;
```

The production path calls `env.AGENT.fetch`. Local development calls the validated `AGENT_BASE_URL`. The proxy removes inbound `authorization`, `cookie`, `cf-access-jwt-assertion`, and `x-flue-internal-token` headers, then adds `Authorization: Bearer ${env.FLUE_INTERNAL_TOKEN}`.

- [ ] Write failing tests for every allowed path, a rejected arbitrary path, stripped caller credentials, method preservation, response streaming, and upstream errors.
- [ ] Implement one catch-all server route that delegates to `proxyAgentRequest`; do not duplicate proxy logic in page routes.
- [ ] Forward `content-type`, `accept`, and request bodies. Set an explicit request size ceiling of 2.5 MB before forwarding.
- [ ] Copy only safe response headers: `content-type`, `cache-control`, and Flue run identifiers. Do not forward `set-cookie`.
- [ ] Configure the Flue React provider to use `/api/flue` as its base path.
- [ ] Add the `AGENT` service binding type to `apps/web/worker-configuration.d.ts`.
- [ ] Run `pnpm --filter web test -- agent-proxy`; expect rejected paths to return 404 and approved workflow traffic to preserve streaming.
- [ ] Run both Workers locally and invoke a stub workflow through `/api/flue`; expect the browser to contact only the web origin.
- [ ] Commit with `git commit -m "feat(web): proxy protected agent workflows"`.
