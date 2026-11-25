import { createFileRoute } from "@tanstack/react-router";
import { NotesPage } from "#src/app/features/notes/NotesPage.tsx";
import { NOTES_READ, notesQuery } from "#src/app/features/notes/queries.ts";
import { requirePermission } from "#src/features/orgs/permissions.ts";

export const Route = createFileRoute("/_authenticated/o/$orgId/(app)/notes")({
  beforeLoad: ({ context, params }) => requirePermission(context.queryClient, params.orgId, NOTES_READ),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(notesQuery(params.orgId)),
  component: NotesPage,
});
