import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { type MessageKey, m } from "#src/core/i18n/messages.ts";
import { EventList } from "#src/core/ui/EventList.tsx";
import { Group } from "#src/core/ui/Group.tsx";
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
  const log = useSuspenseInfiniteQuery(securityLogQuery);

  return (
    <Group title={m.security_log_title} description={m.security_log_description}>
      <EventList label={m.security_log_title} log={log} name={(action) => actions[action]} />
    </Group>
  );
}
