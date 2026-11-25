import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { product } from "#src/app/product.ts";
import { formatDateTime } from "#src/core/i18n/format.ts";
import { type MessageKey, m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { Section } from "#src/core/ui/Section.tsx";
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
  const { data, hasNextPage, fetchNextPage, isFetchingNextPage } = useSuspenseInfiniteQuery(auditLogQuery(org.id));
  const events = data.pages.flat();

  return (
    <Section title={m.org_tab_audit_log} description={m.org_audit_log_description}>
      {events.length === 0 && <p className="text-sm text-muted">{m.org_audit_log_empty}</p>}
      <ul aria-label={m.org_tab_audit_log} className="flex flex-col divide-y divide-line text-sm">
        {events.map((event) => {
          const label = actions[event.action] ?? product.events?.[event.action];
          return (
            <li key={event.id} className="flex justify-between gap-4 py-2">
              <span>{label ? m[label] : event.action}</span>
              <span className="text-muted">
                {formatDateTime(event.at)}
                {event.ip_prefix && ` · ${event.ip_prefix}`}
              </span>
            </li>
          );
        })}
      </ul>
      {hasNextPage && (
        <div>
          <Button variant="secondary" isPending={isFetchingNextPage} onPress={() => fetchNextPage()}>
            {m.common_load_more}
          </Button>
        </div>
      )}
    </Section>
  );
}
