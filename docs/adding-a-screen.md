# Adding a screen for a backend module

This guide adds a product screen for a module the backend exposes. The worked example is `notes`, the frontend counterpart of the backend's `modules/_template`. Every file named here exists in the repository, so you can read the finished version next to each step.

Budget: about 30 minutes once the backend routes exist. The guide was checked by rebuilding the notes screen from it alone; the result passed `e2e/notes.spec.ts` on the first run.

## Where things live

| You need | Import from |
|---|---|
| `api`, `body` | `#src/core/api/client.ts` |
| `queryClient` | `#src/core/api/query-client.ts` |
| `m` (messages) | `#src/core/i18n/messages.ts` |
| `formatDateTime` | `#src/core/i18n/format.ts` |
| `Button`, `TextField`, `Section`, `Notice`, `ConfirmButton`, `ProblemAlert` | `#src/core/ui/<Name>.tsx` |
| `field` (read a form value) | `#src/core/ui/form.ts` |
| `Form` | `react-aria-components` |
| `useOrg`, `requirePermission` | `#src/features/orgs/permissions.ts` |
| `RequireFeature` | `#src/features/billing/RequireFeature.tsx` |
| `useConsent` | `#src/features/privacy/queries.ts` |

Besides `src/app/features/notes/`, `src/features/orgs/ApiKeysPage.tsx` is a good reference for a list with a create form and per-item actions.

## 0. Before you start

- The backend registers the module in its `app/src/lib.rs` and regenerates its contract with `cargo run -p server -- openapi > openapi.json`.
- `pnpm dev` (or `pnpm build && pnpm preview`) and the backend are running, as described in [testing.md](testing.md).
- Product code goes in `src/app/` and in `(app)` route folders only. Upstream never edits them, so your changes merge cleanly ([upgrading.md](upgrading.md)).

## 1. Update the contract

```sh
cp ../backend/openapi.json .
pnpm api
```

Record the backend commit and `sha256sum openapi.json` in `openapi.lock`. `pnpm api` regenerates `src/core/api/schema.d.ts`; the new paths (here `/api/v1/orgs/{org_id}/notes` and `/api/v1/orgs/{org_id}/notes/{id}`) are now typed. If a response body shows as `unknown`, the backend did not declare it; parse it at the boundary like `src/core/api/pending.ts` does.

## 2. Queries and mutations

Create `src/app/features/<module>/queries.ts`. One `queryOptions` per read, one hook per write, nothing else:

```ts
import { queryOptions, useMutation } from "@tanstack/react-query";
import { api, body } from "#src/core/api/client.ts";
import { queryClient } from "#src/core/api/query-client.ts";

export const NOTES_READ = "notes.read";
export const NOTES_WRITE = "notes.write";

export const notesQuery = (orgId: string) =>
  queryOptions({
    queryKey: ["orgs", orgId, "notes"],
    queryFn: () => api.GET("/api/v1/orgs/{org_id}/notes", { params: { path: { org_id: orgId } } }).then(body),
  });

export const useCreateNote = (orgId: string) =>
  useMutation({
    mutationFn: (text: string) =>
      api.POST("/api/v1/orgs/{org_id}/notes", { params: { path: { org_id: orgId } }, body: { body: text } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notesQuery(orgId).queryKey }),
  });

export const useDeleteNote = (orgId: string) =>
  useMutation({
    mutationFn: (id: string) =>
      api.DELETE("/api/v1/orgs/{org_id}/notes/{id}", { params: { path: { org_id: orgId, id } } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notesQuery(orgId).queryKey }),
  });
```

Rules:

- Query keys start with `["orgs", orgId, ...]` for organization data, so leaving or deleting an organization clears them.
- Never catch errors here. The API client turns every failure into a `Problem`, retries step-up and Turnstile challenges by itself, and the query client retries transient failures.
- Permission names are the backend's strings. Keep them as constants next to the queries.

## 3. The page

Create `src/app/features/<module>/<Module>Page.tsx`. Build it from `src/core/ui` (`Button`, `TextField` with `multiline`, `Section`, `ConfirmButton`, `ProblemAlert`, `Notice`) and these hooks:

- `useOrg()` returns the active organization and `can(permission)`. Hide what the member cannot do; the backend still decides.
- `useSuspenseQuery(notesQuery(org.id))` reads data that the route loader already fetched, so the page never shows a spinner.
- Forms are native: `<Form onSubmit>` from `react-aria-components`, `new FormData(event.currentTarget)` and `field(form, "name")`.
- Give each list an `aria-label` (users of assistive technology and the end-to-end tests find it by that name).
- Use `ConfirmButton` for actions that destroy something hard to recreate (members, keys, organizations). Removing an item the user just wrote can be a plain `Button`.
- `<ProblemAlert error={mutation.error} />` under each form shows the right message for every problem type.
- Text comes from `m.*` only.

See `src/app/features/notes/NotesPage.tsx` for the complete page (about 60 lines).

## 4. The route

Create `src/routes/_authenticated/o/$orgId/(app)/<module>.tsx`:

```ts
import { createFileRoute } from "@tanstack/react-router";
import { NotesPage } from "#src/app/features/notes/NotesPage.tsx";
import { NOTES_READ, notesQuery } from "#src/app/features/notes/queries.ts";
import { requirePermission } from "#src/features/orgs/permissions.ts";

export const Route = createFileRoute("/_authenticated/o/$orgId/(app)/notes")({
  beforeLoad: ({ context, params }) => requirePermission(context.queryClient, params.orgId, NOTES_READ),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(notesQuery(params.orgId)),
  component: NotesPage,
});
```

The `_authenticated/o/$orgId` prefix gives you the session guard and the organization context. `requirePermission` shows the forbidden page instead of a broken one. The route tree regenerates when `pnpm dev` or `pnpm build` runs; commit `src/routeTree.gen.ts` with your change.

## 5. Product configuration

In `src/app/product.ts`:

```ts
navigation: [
  { to: "/o/$orgId", label: "product_nav_home" },
  { to: "/o/$orgId/notes", label: "product_nav_notes", permission: "notes.read" },
],
permissions: { "notes.read": "product_permission_notes_read", "notes.write": "product_permission_notes_write" },
events: { "notes.created": "product_event_note_created", "notes.deleted": "product_event_note_deleted" },
```

- `navigation` items with a `permission` are hidden from members who lack it.
- `permissions` labels the module's permissions in the role editor and the API key form.
- `events` labels the module's audit actions in the organization audit log.

## 6. Messages

Add every key to `src/app/messages/en.ts`, then to `src/app/messages/es.ts`. Product keys start with `product_`. For notes that is the navigation label, the page title, the form label and button, the empty state, one label per permission and one per audit event. A key missing from any locale is a TypeScript error, so `pnpm check` tells you what is left.

## 7. Paid features and consent

- Wrap anything a plan unlocks in `<RequireFeature feature="...">` (`src/features/billing/RequireFeature.tsx`) and label the feature in `product.features`.
- Run optional tracking only when `useConsent("product_analytics")` is true.

## 8. Tests

Add `e2e/<module>.spec.ts` with one test that walks the screen as a user with write access and as a member without it. `e2e/notes.spec.ts` shows the pattern: users from `signUp`, organizations and invitations through `page.request`, the UI for everything under test, and a forced request that must answer `403`.

## 9. Check and commit

```sh
pnpm check
pnpm build
pnpm e2e <module>
```

`pnpm build` also enforces the 150 KB initial JavaScript budget. Product routes are code-split, so a new screen should not move it.

## Checklist

- [ ] `openapi.json`, `openapi.lock` and `schema.d.ts` updated together
- [ ] `queries.ts` with typed calls only
- [ ] page using `useOrg`, `useSuspenseQuery`, core UI and `m.*`
- [ ] route with `requirePermission` and a loader
- [ ] navigation, permission and event labels in `product.ts`
- [ ] messages in every locale
- [ ] end-to-end test for both permission levels
- [ ] `pnpm check`, `pnpm build` and the new test pass
