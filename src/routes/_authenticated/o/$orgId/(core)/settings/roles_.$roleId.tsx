import { createFileRoute } from "@tanstack/react-router";
import { ROLES_MANAGE, requirePermission } from "#src/features/orgs/permissions.ts";
import { rolesQuery } from "#src/features/orgs/queries.ts";
import { RolePage } from "#src/features/orgs/RolePage.tsx";

export const Route = createFileRoute("/_authenticated/o/$orgId/(core)/settings/roles_/$roleId")({
  beforeLoad: ({ context, params }) => requirePermission(context.queryClient, params.orgId, ROLES_MANAGE),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(rolesQuery(params.orgId)),
  component: function Role() {
    return <RolePage roleId={Route.useParams().roleId} />;
  },
});
