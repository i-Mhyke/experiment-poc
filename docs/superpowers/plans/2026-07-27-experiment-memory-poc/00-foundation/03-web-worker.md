# Task 3: Scaffold the TanStack Start Worker

**Outcome:** The web app renders on Cloudflare's Vite runtime and imports workspace contracts.

**Documentation:** [TanStack Start installation](https://tanstack.com/start/latest/docs/framework/react/quick-start), [Cloudflare hosting](https://tanstack.com/start/latest/docs/framework/react/guide/hosting), [Cloudflare example](https://tanstack.com/start/latest/docs/framework/react/examples/start-basic-cloudflare)

**Files:** Create `apps/web/package.json`, `tsconfig.json`, `vite.config.ts`, `wrangler.jsonc`, `src/router.tsx`, `src/routes/__root.tsx`, `src/routes/index.tsx`, `src/routes/index.test.tsx`, and `src/styles/app.css`.

**Consumes:** `@experiment-memory/contracts`.

**Architecture and code structure:** `src/router.tsx` creates the generated route tree, `__root.tsx` owns the document, and route modules own loaders plus screen composition. The build produces Cloudflare Worker `experiment-memory-web`.

- [ ] Add a route smoke test asserting `/` redirects to an agency selection state rather than rendering sample TanStack content.
- [ ] Scaffold with the official TanStack Start command, then remove demo routes and dependencies.
- [ ] Add `@cloudflare/vite-plugin` and `wrangler`; configure plugins in this order: `cloudflare({viteEnvironment:{name:'ssr'}})`, `tanstackStart()`, `viteReact()`.
- [ ] Set Wrangler `main` to `@tanstack/react-start/server-entry`, enable `nodejs_compat`, and use compatibility date `2026-06-01`.
- [ ] Add scripts: `dev: vite dev`, `build: vite build && tsc --noEmit`, `preview: vite preview`, `deploy: pnpm build && wrangler deploy`, `deploy:dry-run: pnpm build && wrangler deploy --dry-run`, `cf-typegen: wrangler types`.
- [ ] Make `__root.tsx` own the HTML document, metadata, stylesheet import, error boundary, and `<Outlet />`.
- [ ] Make `/` render a neutral “Select or create an agency” state; Task 28 adds agency navigation.
- [ ] Run `pnpm --filter @experiment-memory/web test -- index.test.tsx`, `pnpm --filter @experiment-memory/web typecheck`, and `pnpm --filter @experiment-memory/web build`; expect PASS.
- [ ] Commit `git commit -m "feat: scaffold TanStack Start web worker"`.
