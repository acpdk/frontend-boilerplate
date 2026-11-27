import type { MessageKey } from "#src/core/i18n/messages.ts";
import type { IconName } from "#src/core/ui/Icon.tsx";
import { API_KEYS_MANAGE, AUDIT_VIEW, BILLING_READ, MEMBERS_READ } from "./permissions.ts";

interface OrgPage {
  path: "general" | "members" | "roles" | "billing" | "api-keys" | "audit-log" | "data";
  label: MessageKey;
  icon: IconName;
  permission?: string;
  ownerOnly?: boolean;
}

const pages: readonly OrgPage[] = [
  { path: "general", label: "org_tab_general", icon: "edit" },
  { path: "members", label: "org_tab_members", icon: "devices", permission: MEMBERS_READ },
  { path: "roles", label: "org_tab_roles", icon: "shield", permission: MEMBERS_READ },
  { path: "billing", label: "org_tab_billing", icon: "star", permission: BILLING_READ },
  { path: "api-keys", label: "org_tab_api_keys", icon: "key", permission: API_KEYS_MANAGE },
  { path: "audit-log", label: "org_tab_audit_log", icon: "archive", permission: AUDIT_VIEW },
  { path: "data", label: "org_tab_data", icon: "download", ownerOnly: true },
];

export const orgPages = (org: { owner: boolean; permissions: readonly string[] } | undefined) =>
  org
    ? pages.filter((page) =>
        page.permission ? org.permissions.includes(page.permission) : !page.ownerOnly || org.owner,
      )
    : [];
