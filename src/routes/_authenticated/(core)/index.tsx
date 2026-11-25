import { createFileRoute, redirect } from "@tanstack/react-router";
import { defaultOrg } from "#src/features/orgs/active-org.ts";
import { orgsQuery } from "#src/features/orgs/queries.ts";

export const Route = createFileRoute("/_authenticated/(core)/")({
  beforeLoad: async ({ context }) => {
    const org = defaultOrg(await context.queryClient.ensureQueryData(orgsQuery));
    if (org) {
      throw redirect({ to: "/o/$orgId", params: { orgId: org.id } });
    }
    throw redirect({ to: "/settings/profile" });
  },
});
