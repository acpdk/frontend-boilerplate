import { createFileRoute } from "@tanstack/react-router";
import { forbidden } from "#src/core/api/problem.ts";
import { orgQuery } from "#src/features/orgs/queries.ts";
import { OrgDataPage } from "#src/features/privacy/OrgDataPage.tsx";
import { orgExportsQuery } from "#src/features/privacy/queries.ts";

export const Route = createFileRoute("/_authenticated/o/$orgId/(core)/settings/data")({
  beforeLoad: async ({ context, params }) => {
    if (!(await context.queryClient.ensureQueryData(orgQuery(params.orgId))).owner) {
      throw forbidden();
    }
  },
  loader: ({ context, params }) => context.queryClient.ensureQueryData(orgExportsQuery(params.orgId)),
  component: OrgDataPage,
});
