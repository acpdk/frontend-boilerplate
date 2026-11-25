import { useQuery } from "@tanstack/react-query";
import { Link, useRouter } from "@tanstack/react-router";
import { m } from "#src/core/i18n/messages.ts";
import { meQuery } from "#src/core/session/queries.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { Notice } from "#src/core/ui/Notice.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { AuthLayout } from "../auth/AuthLayout.tsx";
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
    <AuthLayout title={m.org_invitation_title}>
      {!token && <Notice>{m.auth_link_invalid}</Notice>}
      {token && me.isPending && <p className="text-muted">{m.common_loading}</p>}
      {token && me.isError && (
        <>
          <Notice>{m.org_invitation_sign_in}</Notice>
          <Link to="/sign-in" search={{ next: "/accept-invitation" }} className="underline">
            {m.auth_sign_in_title}
          </Link>
          <Link to="/sign-up" className="underline">
            {m.auth_no_account}
          </Link>
        </>
      )}
      {token && me.data && (
        <>
          <p className="text-sm">{m.org_invitation_as(me.data.email)}</p>
          <ProblemAlert error={accept.error} messages={{ forbidden: m.org_invitation_wrong_account }} />
          <Button isPending={accept.isPending} onPress={() => join(token)}>
            {m.org_invitation_accept}
          </Button>
        </>
      )}
    </AuthLayout>
  );
}
