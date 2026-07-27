# Task 39: Validate Ask Memory end to end

**Outcome:** Browser tests prove that questions retrieve only the active agency's evidence and that every displayed citation resolves to a visible source.

**Documentation:** [Playwright test fixtures](https://playwright.dev/docs/test-fixtures), [Playwright web-first assertions](https://playwright.dev/docs/test-assertions)

**Files:**

- Create `apps/web/e2e/ask-memory.spec.ts`.
- Create `apps/web/e2e/fixtures/questions.ts`.

**Architecture and code structure:** The specification uses deterministic workflow adapters and a cross-agency decoy, then checks answer, citation, route, and abstention behavior. The test flow is:

1. Seed Alpha with two relevant experiments and Beta with a strongly matching decoy.
2. Ask Alpha a fixture question.
3. Wait for the Flue run to complete.
4. Assert the answer cites Alpha evidence and never contains the Beta title, ID, or passage.
5. Open every citation and confirm its detail route belongs to Alpha.
6. Ask a question with no supporting experiment and assert the evidence-gap state.

- [ ] Stub query analysis, embeddings, and answer synthesis with deterministic fixtures in CI.
- [ ] Assert the stage order is visible and the submit button cannot start a second concurrent run.
- [ ] Assert page refresh keeps the question text and does not automatically spend another model call.
- [ ] Assert no citation URL contains an agency ID different from the route.
- [ ] Run `pnpm --filter web e2e -- ask-memory.spec.ts`; expect PASS.
- [ ] Run one opt-in real-model smoke case and record the returned citation IDs for the release checklist.
- [ ] Commit with `git commit -m "test(web): cover grounded ask memory flow"`.
