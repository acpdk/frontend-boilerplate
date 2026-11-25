import { useSuspenseQuery } from "@tanstack/react-query";
import { formatDateTime } from "#src/core/i18n/format.ts";
import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { Section } from "#src/core/ui/Section.tsx";
import { sessionsQuery, useRevokeOtherSessions, useRevokeSession } from "./queries.ts";

export function SessionsSection() {
  const { data: sessions } = useSuspenseQuery(sessionsQuery);
  const revoke = useRevokeSession();
  const revokeOthers = useRevokeOtherSessions();

  return (
    <Section title={m.security_sessions_title} description={m.security_sessions_description}>
      <ul aria-label={m.security_sessions_title} className="flex flex-col divide-y divide-line">
        {sessions.map((session) => (
          <li key={session.id} className="flex items-center justify-between gap-4 py-2">
            <div className="flex min-w-0 flex-col">
              <span className="truncate font-medium" title={session.user_agent}>
                {session.user_agent || m.security_unknown_device}
              </span>
              <span className="text-sm text-muted">
                {session.current
                  ? m.security_this_device
                  : m.security_last_seen(formatDateTime(session.last_seen_at), session.ip_prefix)}
              </span>
            </div>
            {!session.current && (
              <Button variant="secondary" onPress={() => revoke.mutate(session.id)}>
                {m.security_sign_out_device}
              </Button>
            )}
          </li>
        ))}
      </ul>
      <ProblemAlert error={revoke.error ?? revokeOthers.error} />
      {sessions.length > 1 && (
        <div>
          <Button variant="secondary" isPending={revokeOthers.isPending} onPress={() => revokeOthers.mutate()}>
            {m.security_sign_out_others}
          </Button>
        </div>
      )}
    </Section>
  );
}
