# Task 37: Connect Ask Memory to the grounded answer workflow

**Outcome:** `/agencies/$agencyId/ask` accepts a question, starts the agency-scoped Flue workflow, observes its run, and stores the question in route state.

**Documentation:** [TanStack Router search parameters](https://tanstack.com/router/latest/docs/framework/react/guide/search-params), [Flue invoke a workflow](https://flueframework.com/docs/guide/react/#invoke-a-workflow), [Flue observe a workflow run](https://flueframework.com/docs/guide/react/#observe-a-workflow-run), [Valibot string schema](https://valibot.dev/api/string/)

**Files:**

- Create `apps/web/src/routes/agencies.$agencyId.ask.tsx`.
- Create `apps/web/src/features/ask-memory/ask-memory.schema.ts`.
- Create `apps/web/src/features/ask-memory/use-ask-memory.ts`.
- Create `apps/web/src/features/ask-memory/use-ask-memory.test.tsx`.

**Architecture and code structure:**

```ts
type AskMemoryState =
  | { status: "idle" }
  | { status: "running"; runId: string; stage: string }
  | { status: "complete"; runId: string; result: AskMemoryOutput }
  | { status: "error"; runId?: string; message: string };

export function useAskMemory(agencyId: string): {
  state: AskMemoryState;
  ask(question: string): Promise<void>;
  retry(): Promise<void>;
};
```

The invocation payload is `{ agencyId, question }`. The browser sends it through `/api/flue`; the agent validates the agency again and all retrieval runs inside the matching agency transaction.

- [ ] Write failing tests for empty input, whitespace, more than 1,000 characters, successful invocation, stage updates, workflow failure, retry, stale run completion, and agency route change.
- [ ] Validate and trim the question before invocation. Disable duplicate submission while a run is active.
- [ ] Put `q` in the typed URL search state after submit so a refresh preserves the question text, but never auto-rerun on page load.
- [ ] Observe only the current `runId`; ignore late events from a previous run.
- [ ] Cancel local observation when the route agency changes and clear the previous answer.
- [ ] Translate upstream errors to one safe user message and retain a retry action.
- [ ] Run `pnpm --filter web test -- use-ask-memory`; expect no agent hostname or internal token in request assertions.
- [ ] Commit with `git commit -m "feat(web): connect ask memory workflow"`.

