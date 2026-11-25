import { createFileRoute } from "@tanstack/react-router";
import { MEMBERS_READ, requirePermission } from "#src/features/orgs/permissions.ts";
import { rolesQuery } from "#src/features/orgs/queries.ts";
import { RolesPage } from "#src/features/orgs/RolesPage.tsx";

export const Route = createFileRoute("/_authenticated/o/$orgId/(core)/settings/roles")({
  beforeLoad: ({ context, params }) => requirePermission(context.queryClient, params.orgId, MEMBERS_READ),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(rolesQuery(params.orgId)),
  component: RolesPage,
});
