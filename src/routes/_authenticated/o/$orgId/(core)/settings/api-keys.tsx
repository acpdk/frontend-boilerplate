import { createFileRoute } from "@tanstack/react-router";
import { ApiKeysPage } from "#src/features/orgs/ApiKeysPage.tsx";
import { API_KEYS_MANAGE, requirePermission } from "#src/features/orgs/permissions.ts";
import { apiKeysQuery } from "#src/features/orgs/queries.ts";

export const Route = createFileRoute("/_authenticated/o/$orgId/(core)/settings/api-keys")({
  beforeLoad: ({ context, params }) => requirePermission(context.queryClient, params.orgId, API_KEYS_MANAGE),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(apiKeysQuery(params.orgId)),
  component: ApiKeysPage,
});
