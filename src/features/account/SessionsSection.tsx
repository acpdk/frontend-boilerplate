import { useSuspenseQuery } from "@tanstack/react-query";
import { formatDateTime } from "#src/core/i18n/format.ts";
import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { Group, Row } from "#src/core/ui/Group.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { sessionsQuery, useRevokeOtherSessions, useRevokeSession } from "./queries.ts";

export function SessionsSection() {
  const { data: sessions } = useSuspenseQuery(sessionsQuery);
  const revoke = useRevokeSession();
  const revokeOthers = useRevokeOtherSessions();

  return (
    <Group title={m.security_sessions_title} description={m.security_sessions_description}>
      <ul aria-label={m.security_sessions_title} className="list">
        {sessions.map((session) => (
          <Row
            key={session.id}
            title={<span title={session.user_agent}>{session.user_agent || m.security_unknown_device}</span>}
            sub={
              session.current
                ? m.security_this_device
                : m.security_last_seen(formatDateTime(session.last_seen_at), session.ip_prefix)
            }
          >
            {!session.current && (
              <Button size="sm" onClick={() => revoke.mutate(session.id)}>
                {m.security_sign_out_device}
              </Button>
            )}
          </Row>
        ))}
      </ul>
      <ProblemAlert error={revoke.error ?? revokeOthers.error} />
      {sessions.length > 1 && (
        <div>
          <Button variant="danger" pending={revokeOthers.isPending} onClick={() => revokeOthers.mutate()}>
            {m.security_sign_out_others}
          </Button>
        </div>
      )}
    </Group>
  );
}
