# Task 1: Create the pnpm workspace

**Outcome:** A type-checkable workspace with shared TypeScript settings and repeatable root commands.

**Documentation:** [pnpm workspaces](https://pnpm.io/workspaces), [TypeScript project references](https://www.typescriptlang.org/docs/handbook/project-references.html)

**Files:** Create `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `.gitignore`, and `tests/workspace.test.ts`.

**Architecture and code structure:** The root owns shared compiler and command policy. Workspace packages are named `@experiment-memory/contracts`, `@experiment-memory/database`, and `@experiment-memory/memory`; applications remain under `apps/*`.

- [ ] Write `tests/workspace.test.ts` to read the root manifests and assert the package globs are exactly `apps/*` and `packages/*`, Node is `>=22.19.0`, and `typecheck`, `test`, `build`, and `check` scripts exist.
- [ ] Run `pnpm exec vitest run tests/workspace.test.ts`; expect failure because the manifests do not exist.
- [ ] Create `pnpm-workspace.yaml`:

```yaml
packages:
  - apps/*
  - packages/*
```

- [ ] Create root `package.json` with `"private": true`, `"type": "module"`, `"packageManager": "pnpm@11.9.0"`, `"engines": {"node": ">=22.19.0"}`, and scripts:

```json
{
  "typecheck": "pnpm -r --if-present typecheck",
  "test": "pnpm -r --if-present test",
  "build": "pnpm -r --if-present build",
  "check": "pnpm typecheck && pnpm test && pnpm build"
}
```

- [ ] Add root dev dependencies `typescript@^5.9.3` and `vitest@^4.1.10`.
- [ ] Create `tsconfig.base.json` with `target: ES2022`, `module: ESNext`, `moduleResolution: Bundler`, `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`, `verbatimModuleSyntax: true`, and `skipLibCheck: true`.
- [ ] Create `.gitignore` containing `node_modules`, `dist`, `.output`, `.wrangler`, `.dev.vars*`, `.env*`, coverage output, Playwright output, and `.DS_Store`.
- [ ] Run `pnpm install && pnpm exec vitest run tests/workspace.test.ts`; expect PASS.
- [ ] Commit with `git add package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json .gitignore tests/workspace.test.ts && git commit -m "chore: initialize pnpm workspace"`.
