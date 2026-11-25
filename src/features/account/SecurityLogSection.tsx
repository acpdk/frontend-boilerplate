import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { formatDateTime } from "#src/core/i18n/format.ts";
import { type MessageKey, m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { Section } from "#src/core/ui/Section.tsx";
import { securityLogQuery } from "./queries.ts";

const actions: Partial<Record<string, MessageKey>> = {
  "identity.login": "event_login",
  "identity.login_failed": "event_login_failed",
  "identity.logout": "event_logout",
  "identity.signup": "event_signup",
  "identity.password_changed": "event_password_changed",
  "identity.password_reset": "event_password_reset",
  "identity.totp_enabled": "event_totp_enabled",
  "identity.totp_disabled": "event_totp_disabled",
  "identity.recovery_code_used": "event_recovery_code_used",
  "identity.passkey_added": "event_passkey_added",
  "identity.passkey_removed": "event_passkey_removed",
  "identity.provider_linked": "event_provider_linked",
  "identity.provider_unlinked": "event_provider_unlinked",
  "identity.session_revoked": "event_session_revoked",
};

export function SecurityLogSection() {
  const { data, hasNextPage, fetchNextPage, isFetchingNextPage } = useSuspenseInfiniteQuery(securityLogQuery);

  return (
    <Section title={m.security_log_title} description={m.security_log_description}>
      <ul className="flex flex-col divide-y divide-line text-sm">
        {data.pages.flat().map((event) => {
          const label = actions[event.action];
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
