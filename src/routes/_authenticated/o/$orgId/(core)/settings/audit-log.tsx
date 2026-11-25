import { createFileRoute } from "@tanstack/react-router";
import { AuditLogPage } from "#src/features/orgs/AuditLogPage.tsx";
import { AUDIT_VIEW, requirePermission } from "#src/features/orgs/permissions.ts";
import { auditLogQuery } from "#src/features/orgs/queries.ts";

export const Route = createFileRoute("/_authenticated/o/$orgId/(core)/settings/audit-log")({
  beforeLoad: ({ context, params }) => requirePermission(context.queryClient, params.orgId, AUDIT_VIEW),
  loader: ({ context, params }) => context.queryClient.ensureInfiniteQueryData(auditLogQuery(params.orgId)),
  component: AuditLogPage,
});
