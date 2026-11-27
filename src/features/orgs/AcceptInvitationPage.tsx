import { useQuery } from "@tanstack/react-query";
import { Link, useRouter } from "@tanstack/react-router";
import { m } from "#src/core/i18n/messages.ts";
import { meQuery } from "#src/core/session/queries.ts";
import { Notice } from "#src/core/ui/Banner.tsx";
import { Button } from "#src/core/ui/Button.tsx";
import { Gate } from "#src/core/ui/Gate.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { forgetInvitation, keepInvitationFromUrl } from "./pending-invitation.ts";
import { useAcceptInvitation } from "./queries.ts";

export function AcceptInvitationPage() {
  const router = useRouter();
  const token = keepInvitationFromUrl();
  const me = useQuery({ ...meQuery, retry: false });
  const accept = useAcceptInvitation();

  function join(invitation: string) {
    accept.mutate(invitation, {
      onSuccess: (orgId) => {
        forgetInvitation();
        void router.navigate({ to: "/o/$orgId", params: { orgId } });
      },
    });
  }

  return (
    <Gate title={m.org_invitation_title}>
      {!token && <Notice>{m.auth_link_invalid}</Notice>}
      {token && me.isPending && <p className="hint">{m.common_loading}</p>}
      {token && me.isError && (
        <>
          <Notice>{m.org_invitation_sign_in}</Notice>
          <Link to="/sign-in" search={{ next: "/accept-invitation" }}>
            {m.auth_sign_in_title}
          </Link>
          <Link to="/sign-up">{m.auth_no_account}</Link>
        </>
      )}
      {token && me.data && (
        <>
          <p>{m.org_invitation_as(me.data.email)}</p>
          <ProblemAlert error={accept.error} messages={{ forbidden: m.org_invitation_wrong_account }} />
          <Button variant="primary" size="lg" block pending={accept.isPending} onClick={() => join(token)}>
            {m.org_invitation_accept}
          </Button>
        </>
      )}
    </Gate>
  );
}
