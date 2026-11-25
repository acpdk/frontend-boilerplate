import { createFileRoute, notFound } from "@tanstack/react-router";
import { isProblem } from "#src/core/api/problem.ts";
import { forgetOrg, rememberOrg } from "#src/features/orgs/active-org.ts";
import { orgQuery } from "#src/features/orgs/queries.ts";

export const Route = createFileRoute("/_authenticated/o/$orgId")({
  loader: async ({ context, params }) => {
    try {
      await context.queryClient.ensureQueryData(orgQuery(params.orgId));
    } catch (error) {
      forgetOrg(params.orgId);
      throw isProblem(error, "not-found") || isProblem(error, "invalid-request") ? notFound() : error;
    }
    rememberOrg(params.orgId);
  },
});
