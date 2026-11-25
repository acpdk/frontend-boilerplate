import { type QueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { forbidden } from "#src/core/api/problem.ts";
import type { MessageKey } from "#src/core/i18n/messages.ts";
import { orgQuery } from "./queries.ts";

export const ORG_UPDATE = "org.update";
export const MEMBERS_READ = "members.read";
export const MEMBERS_INVITE = "members.invite";
export const MEMBERS_MANAGE = "members.manage";
export const ROLES_MANAGE = "roles.manage";
export const API_KEYS_MANAGE = "api_keys.manage";
export const AUDIT_VIEW = "audit.view";
export const BILLING_READ = "billing.read";
export const BILLING_MANAGE = "billing.manage";

export const permissionLabels: Partial<Record<string, MessageKey>> = {
  "org.update": "permission_org_update",
  "org.delete": "permission_org_delete",
  "members.read": "permission_members_read",
  "members.invite": "permission_members_invite",
  "members.manage": "permission_members_manage",
  "roles.manage": "permission_roles_manage",
  "api_keys.manage": "permission_api_keys_manage",
  "audit.view": "permission_audit_view",
  "billing.read": "permission_billing_read",
  "billing.manage": "permission_billing_manage",
};

export function useOrg() {
  const { orgId } = useParams({ from: "/_authenticated/o/$orgId" });
  const { data: org } = useSuspenseQuery(orgQuery(orgId));
  return { org, can: (permission: string) => org.permissions.includes(permission) };
}

export async function requirePermission(queryClient: QueryClient, orgId: string, permission: string): Promise<void> {
  const org = await queryClient.ensureQueryData(orgQuery(orgId));
  if (!org.permissions.includes(permission)) {
    throw forbidden();
  }
}
