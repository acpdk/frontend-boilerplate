# Adding a screen for a backend module

This guide adds a product screen for a module your product's backend exposes. The worked example is `notes`, the frontend counterpart of the backend boilerplate's `modules/_template`. The boilerplate does not ship it, because the backend boilerplate does not register that module: registering it is a change your product makes in its own backend repository. All the code you need is in this guide.

Budget: about 30 minutes once the backend routes exist. The guide was checked by building the notes screen from it alone; the result passed type checks, the size budget and an end-to-end test for both permission levels on the first run.

## Where things live

| You need | Import from |
|---|---|
| `api`, `body` | `#src/core/api/client.ts` |
| `queryClient` | `#src/core/api/query-client.ts` |
| `m` (messages) | `#src/core/i18n/messages.ts` |
| `formatDateTime` | `#src/core/i18n/format.ts` |
| `Button`, `ConfirmButton`, `ProblemAlert`, `Empty`, `Page` | `#src/core/ui/<Name>.tsx` |
| `TextField`, `TextArea`, `SelectField`, `CheckList` | `#src/core/ui/Field.tsx` |
| `Group`, `Row`, `Setting`, `LinkRow` | `#src/core/ui/Group.tsx` |
| `Notice`, `Alert` | `#src/core/ui/Banner.tsx` |
| `toast`, `copyText` | `#src/core/ui/Toast.tsx`, `#src/core/ui/copy.ts` |
| `field`, `values` (read form values) | `#src/core/ui/form.ts` |
| `useOrg`, `requirePermission` | `#src/features/orgs/permissions.ts` |
| `RequireFeature` | `#src/features/billing/RequireFeature.tsx` |
| `useConsent` | `#src/features/privacy/queries.ts` |

`src/features/orgs/ApiKeysPage.tsx` is a good reference for a list with a create form and per-item actions, and `src/app/features/home/HomePage.tsx` for a product page inside an organization.

## 0. Before you start

- Your product's backend registers the module (for the template, in its `app/src/lib.rs`) and regenerates its contract with `cargo run -p server -- openapi > openapi.json`. That happens in the backend repository; this repository only consumes the resulting `openapi.json`.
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

Create `src/app/features/<module>/<Module>Page.tsx`. Screens follow the DK design system ([design.md](design.md)): the components in `src/core/ui` render the kit's classes, so a screen never writes its own CSS or colors.

- `useOrg()` returns the active organization and `can(permission)`. Hide what the member cannot do; the backend still decides.
- `useSuspenseQuery(notesQuery(org.id))` reads data that the route loader already fetched, so the page never shows a spinner.
- Forms are native: `<form className="stack" onSubmit>`, `new FormData(event.currentTarget)` and `field(form, "name")`. Fields show the browser's validation message under the input.
- One `variant="primary"` button per view: the main action. Everything else is the default secondary button, `danger` for destructive text buttons.
- Lists are `<ul className="list" aria-label=…>` with one `Row` per item. The label is how assistive technology and the end-to-end tests find the list.
- Use `ConfirmButton` for actions that cannot be undone (members, keys, organizations). Removing an item the user just wrote can be a plain `Button`.
- `<ProblemAlert error={mutation.error} />` under each form shows the right message for every problem type. Confirm a finished action with `toast(m.…)`.
- Editing something with more than two fields, a flow of several steps or a detail view is a page with Back (`Page`, its own route), never a dialog. Dialogs are only for confirmation, a quick one-field request and choosing one option.
- Text comes from `m.*` only, in sentence case, addressing the user directly.

The complete page, `src/app/features/notes/NotesPage.tsx`:

```tsx
import { useSuspenseQuery } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { formatDateTime } from "#src/core/i18n/format.ts";
import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { Empty } from "#src/core/ui/Empty.tsx";
import { TextArea } from "#src/core/ui/Field.tsx";
import { field } from "#src/core/ui/form.ts";
import { Row } from "#src/core/ui/Group.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { useOrg } from "#src/features/orgs/permissions.ts";
import { NOTES_WRITE, notesQuery, useCreateNote, useDeleteNote } from "./queries.ts";

export function NotesPage() {
  const { org, can } = useOrg();
  const { data: notes } = useSuspenseQuery(notesQuery(org.id));
  const create = useCreateNote(org.id);
  const remove = useDeleteNote(org.id);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    create.mutate(field(new FormData(form), "body"), { onSuccess: () => form.reset() });
  }

  return (
    <div className="stack">
      <div className="view-head">
        <h1>{m.product_notes_title}</h1>
      </div>
      {can(NOTES_WRITE) && (
        <form className="stack" onSubmit={submit}>
          <TextArea label={m.product_notes_new} name="body" maxLength={10_000} required />
          <ProblemAlert error={create.error} />
          <div>
            <Button variant="primary" type="submit" pending={create.isPending}>
              {m.product_notes_add}
            </Button>
          </div>
        </form>
      )}
      {notes.length === 0 ? (
        <Empty title={m.product_notes_empty} />
      ) : (
        <ul aria-label={m.product_notes_title} className="list">
          {notes.map((note) => (
            <Row key={note.id} title={note.body} sub={formatDateTime(note.created_at)}>
              {can(NOTES_WRITE) && (
                <Button variant="danger" size="sm" onClick={() => remove.mutate(note.id)}>
                  {m.common_remove}
                </Button>
              )}
            </Row>
          ))}
        </ul>
      )}
      <ProblemAlert error={remove.error} />
    </div>
  );
}
```

Pages inside the organization shell render in the view next to the navigation. A route that is a page with Back (settings, editors, detail views) sets `staticData: { page: true }` on its layout route and renders `<Page title parent>`; `src/routes/_authenticated/o/$orgId/(core)/settings.tsx` and `src/features/orgs/RolePage.tsx` show both halves.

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
  { to: "/o/$orgId", label: "product_nav_home", icon: "star" },
  { to: "/o/$orgId/notes", label: "product_nav_notes", icon: "edit", permission: "notes.read" },
],
permissions: { "notes.read": "product_permission_notes_read", "notes.write": "product_permission_notes_write" },
events: { "notes.created": "product_event_note_created", "notes.deleted": "product_event_note_deleted" },
```

- `navigation` items with a `permission` are hidden from members who lack it. `icon` is a name from the DK icon set (`src/core/ui/dk/icons.ts`); the items also appear in the command palette (Ctrl K).
- `permissions` labels the module's permissions in the role editor and the API key form.
- `events` labels the module's audit actions in the organization audit log.

## 6. Messages

Add every key to `src/app/messages/en.ts`, then to `src/app/messages/es.ts`. Product keys start with `product_`. For notes that is the navigation label, the page title, the form label and button, the empty state, one label per permission and one per audit event. A key missing from any locale is a TypeScript error, so `pnpm check` tells you what is left.

## 7. Paid features and consent

- Wrap anything a plan unlocks in `<RequireFeature feature="...">` (`src/features/billing/RequireFeature.tsx`) and label the feature in `product.features`.
- Run optional tracking only when `useConsent("product_analytics")` is true.

## 8. Tests

Add `e2e/<module>.spec.ts` with one test that walks the screen as a user with write access and as a member without it. `e2e/orgs.spec.ts` shows the pattern: users from `signUp`, a second browser context for the member, the UI for everything under test, and a forced request that must answer `403`. Setup that other tests already cover can go through `page.request` (`await page.request.post("/api/v1/orgs", { data: { name }, headers: { origin: baseURL } })`).

## 9. Check and commit

```sh
pnpm check
pnpm build
pnpm e2e <module>
```

`pnpm build` also enforces the 150 KB budget for the first load of sign-in and of the signed-in home. Product routes are code-split, so a new screen should not move it; anything imported by `AppLayout` or the home page does.

## Checklist

- [ ] `openapi.json`, `openapi.lock` and `schema.d.ts` updated together
- [ ] `queries.ts` with typed calls only
- [ ] page using `useOrg`, `useSuspenseQuery`, core UI and `m.*`; one primary action, no CSS of its own
- [ ] route with `requirePermission` and a loader
- [ ] navigation, permission and event labels in `product.ts`
- [ ] messages in every locale
- [ ] end-to-end test for both permission levels
- [ ] `pnpm check`, `pnpm build` and the new test pass
