import { Link, Outlet } from "@tanstack/react-router";
import { m } from "#src/core/i18n/messages.ts";
import { API_KEYS_MANAGE, AUDIT_VIEW, BILLING_READ, MEMBERS_READ, useOrg } from "./permissions.ts";

const tabs = [
  { to: "/o/$orgId/settings/general", label: () => m.org_tab_general },
  { to: "/o/$orgId/settings/members", label: () => m.org_tab_members, permission: MEMBERS_READ },
  { to: "/o/$orgId/settings/roles", label: () => m.org_tab_roles, permission: MEMBERS_READ },
  { to: "/o/$orgId/settings/billing", label: () => m.org_tab_billing, permission: BILLING_READ },
  { to: "/o/$orgId/settings/api-keys", label: () => m.org_tab_api_keys, permission: API_KEYS_MANAGE },
  { to: "/o/$orgId/settings/audit-log", label: () => m.org_tab_audit_log, permission: AUDIT_VIEW },
  { to: "/o/$orgId/settings/data", label: () => m.org_tab_data, ownerOnly: true },
] as const;

export function OrgSettingsLayout() {
  const { org, can } = useOrg();
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">{m.org_settings_title(org.name)}</h1>
      <nav className="flex flex-wrap gap-4 border-b border-line">
        {tabs
          .filter((tab) => ("permission" in tab ? can(tab.permission) : !("ownerOnly" in tab) || org.owner))
          .map((tab) => (
            <Link
              key={tab.to}
              to={tab.to}
              params={{ orgId: org.id }}
              className="-mb-px border-b-2 border-transparent pb-2 text-muted [&.active]:border-accent [&.active]:text-ink"
            >
              {tab.label()}
            </Link>
          ))}
      </nav>
      <Outlet />
    </main>
  );
}
