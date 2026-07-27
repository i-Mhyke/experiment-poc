# Task 28: Build the agency-scoped application shell

**Outcome:** Every screen runs beneath `/agencies/$agencyId`, displays the active agency, and cannot load data until the route agency has been validated.

**Documentation:** [TanStack Router file-based routing](https://tanstack.com/router/latest/docs/framework/react/routing/file-based-routing), [TanStack Router path parameters](https://tanstack.com/router/latest/docs/framework/react/guide/path-params), [TanStack Start server functions](https://tanstack.com/start/latest/docs/framework/react/guide/server-functions), [Valibot `safeParse`](https://valibot.dev/api/safeParse/)

**Files:**

- Create `apps/web/src/routes/agencies.$agencyId.tsx`.
- Create `apps/web/src/features/agencies/agency-shell.tsx`, `agency-switcher.tsx`, `agency-create-dialog.tsx`, and `agency.schemas.ts`.
- Create `apps/web/src/server/agencies.ts`.
- Create `apps/web/src/features/agencies/agency-shell.test.tsx` and `apps/web/src/server/agencies.test.ts`.

**Architecture and code structure:**

```ts
export type AgencyShellData = {
  agency: { id: string; name: string; slug: string };
  agencies: Array<{ id: string; name: string; slug: string }>;
};

export const loadAgencyShell: (agencyId: string) => Promise<AgencyShellData>;
export const createAgency: (input: { name: string; slug: string }) => Promise<{ id: string }>;
```

`loadAgencyShell` validates the UUID, uses the platform database role only to list and resolve agencies, and returns no experiment data. Child loaders receive the validated `agency.id`; they must never accept an agency ID from form data when a route parameter already supplies it.

- [ ] Write failing tests for a valid agency, an unknown UUID, malformed UUID, agency switching, and agency creation with a duplicate slug.
- [ ] Add the parent route loader and return a not-found response for an unknown agency.
- [ ] Render the shared navigation with links to Memory, Ask, and Patterns. Keep Experiment Detail reachable from Memory rather than adding a primary navigation item.
- [ ] Add a switcher that navigates to the same screen under the selected agency when that route exists; otherwise navigate to the selected agency's Memory page.
- [ ] Add the create-agency dialog with `name` and `slug`; trim both values, lowercase the slug, and reject characters outside `[a-z0-9-]`.
- [ ] Keep the active agency ID in the URL. Do not put it in a client-controlled cookie or global mutable singleton.
- [ ] Run `pnpm --filter web test -- agency-shell` and `pnpm --filter web typecheck`; expect all cases to pass.
- [ ] Manually open two agency URLs in separate tabs and confirm each tab retains its own agency context.
- [ ] Commit with `git commit -m "feat(web): add agency-scoped application shell"`.
