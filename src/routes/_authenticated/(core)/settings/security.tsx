import { createFileRoute } from "@tanstack/react-router";
import { linkedProvidersQuery } from "#src/core/session/oidc.ts";
import { passkeysQuery, securityLogQuery, sessionsQuery } from "#src/features/account/queries.ts";
import { SecurityPage } from "#src/features/account/SecurityPage.tsx";
import { providersQuery } from "#src/features/auth/queries.ts";

export const Route = createFileRoute("/_authenticated/(core)/settings/security")({
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(passkeysQuery),
      queryClient.ensureQueryData(sessionsQuery),
      queryClient.ensureQueryData(providersQuery),
      queryClient.ensureQueryData(linkedProvidersQuery),
      queryClient.ensureInfiniteQueryData(securityLogQuery),
    ]),
  component: SecurityPage,
});
