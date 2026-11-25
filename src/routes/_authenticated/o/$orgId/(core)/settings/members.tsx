import { createFileRoute } from "@tanstack/react-router";
import { MembersPage } from "#src/features/orgs/MembersPage.tsx";
import { MEMBERS_READ, requirePermission } from "#src/features/orgs/permissions.ts";
import { invitationsQuery, membersQuery, rolesQuery } from "#src/features/orgs/queries.ts";

export const Route = createFileRoute("/_authenticated/o/$orgId/(core)/settings/members")({
  beforeLoad: ({ context, params }) => requirePermission(context.queryClient, params.orgId, MEMBERS_READ),
  loader: ({ context: { queryClient }, params: { orgId } }) =>
    Promise.all([
      queryClient.ensureQueryData(membersQuery(orgId)),
      queryClient.ensureQueryData(rolesQuery(orgId)),
      queryClient.ensureQueryData(invitationsQuery(orgId)),
    ]),
  component: MembersPage,
});
