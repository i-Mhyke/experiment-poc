# Task 38: Build the Ask Memory answer interface

**Outcome:** Answers show their supporting experiments and passages, clearly state evidence gaps, and let users open each cited experiment.

**Documentation:** [shadcn/ui textarea](https://ui.shadcn.com/docs/components/textarea), [shadcn/ui alert](https://ui.shadcn.com/docs/components/alert), [WAI-ARIA status role](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles/status_role)

**Files:**

- Create `apps/web/src/features/ask-memory/ask-memory.tsx`.
- Create `apps/web/src/features/ask-memory/question-form.tsx`.
- Create `apps/web/src/features/ask-memory/answer-panel.tsx`.
- Create `apps/web/src/features/ask-memory/citation-list.tsx`.
- Create `apps/web/src/features/ask-memory/evidence-gap.tsx`.
- Create `apps/web/src/features/ask-memory/ask-memory.test.tsx`.

**Architecture and code structure:**

```txt
AskMemory
├── QuestionForm
├── WorkflowStatus
└── AnswerPanel
    ├── AnswerBody
    ├── EvidenceGap
    └── CitationList
```

`AnswerBody` renders plain paragraphs and lists from structured answer sections; it does not render model-supplied HTML. Citation chips resolve only IDs present in the validated workflow output.

- [ ] Write failing tests for idle, running, complete, insufficient-evidence, error, citation click, and mixed reported/inferred answer cases.
- [ ] Add three example question buttons drawn from the POC domain; clicking one fills the form but does not submit it.
- [ ] Announce stage changes through a polite status region and focus the answer heading after completion.
- [ ] Render “Not enough evidence” when `answerability` is insufficient and list the missing facts returned by the workflow.
- [ ] Render each citation with experiment title, source label, evidence type, and a route link under the active agency.
- [ ] Show inferred support with an explicit `Inferred` label beside the cited text.
- [ ] Do not support arbitrary Markdown or HTML in the POC; map validated answer sections to React elements.
- [ ] Run `pnpm --filter web test -- ask-memory`; expect every answer claim fixture to have at least one visible citation.
- [ ] Test at 320 px and desktop widths, and complete the flow with keyboard controls only.
- [ ] Commit with `git commit -m "feat(web): present grounded memory answers"`.
