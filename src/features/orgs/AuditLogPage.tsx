import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { product } from "#src/app/product.ts";
import type { MessageKey } from "#src/core/i18n/messages.ts";
import { m } from "#src/core/i18n/messages.ts";
import { EventList } from "#src/core/ui/EventList.tsx";
import { Page } from "#src/core/ui/Page.tsx";
import { useOrg } from "./permissions.ts";
import { auditLogQuery } from "./queries.ts";

const actions: Partial<Record<string, MessageKey>> = {
  "tenancy.org_updated": "event_org_updated",
  "tenancy.ownership_transferred": "event_ownership_transferred",
  "tenancy.member_role_changed": "event_member_role_changed",
  "tenancy.member_removed": "event_member_removed",
  "tenancy.invitation_created": "event_invitation_created",
  "tenancy.invitation_revoked": "event_invitation_revoked",
  "tenancy.invitation_accepted": "event_invitation_accepted",
  "tenancy.role_created": "event_role_created",
  "tenancy.role_updated": "event_role_updated",
  "tenancy.role_deleted": "event_role_deleted",
  "tenancy.api_key_created": "event_api_key_created",
  "tenancy.api_key_revoked": "event_api_key_revoked",
};

export function AuditLogPage() {
  const { org } = useOrg();
  const log = useSuspenseInfiniteQuery(auditLogQuery(org.id));

  return (
    <Page title={m.org_tab_audit_log} parent="/settings">
      <p className="page-lead">{m.org_audit_log_description}</p>
      <EventList
        label={m.org_tab_audit_log}
        log={log}
        name={(action) => actions[action] ?? product.events?.[action]}
        empty={m.org_audit_log_empty}
      />
    </Page>
  );
}
