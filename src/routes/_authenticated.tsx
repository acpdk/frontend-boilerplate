import { createFileRoute, redirect } from "@tanstack/react-router";
import { isProblem } from "#src/core/api/problem.ts";
import { signInPath } from "#src/core/session/next.ts";
import { meQuery } from "#src/core/session/queries.ts";
import { orgsQuery } from "#src/features/orgs/queries.ts";
import { AppLayout } from "#src/features/shell/AppLayout.tsx";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async ({ context, location }) => {
    try {
      await Promise.all([context.queryClient.ensureQueryData(meQuery), context.queryClient.ensureQueryData(orgsQuery)]);
    } catch (error) {
      if (isProblem(error, "unauthenticated")) {
        throw redirect({ href: signInPath({ pathname: location.pathname, search: location.searchStr }) });
      }
      if (isProblem(error, "mfa-required")) {
        throw redirect({ to: "/mfa", search: { next: location.pathname + location.searchStr } });
      }
      throw error;
    }
  },
  component: AppLayout,
});
