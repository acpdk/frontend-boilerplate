import { Link, useRouter } from "@tanstack/react-router";
import { m } from "#src/core/i18n/messages.ts";
import { urlToken } from "#src/core/session/url-secrets.ts";
import { Notice } from "#src/core/ui/Banner.tsx";
import { Button } from "#src/core/ui/Button.tsx";
import { Gate } from "#src/core/ui/Gate.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { pendingInvitation } from "../orgs/pending-invitation.ts";
import { useVerifyEmail } from "./queries.ts";

export function VerifyEmailPage() {
  const router = useRouter();
  const token = urlToken();
  const verify = useVerifyEmail();

  function confirm(value: string) {
    verify.mutate(value, {
      onSuccess: (result) => {
        if (result === "signed-in") {
          router.history.push(pendingInvitation() ? "/accept-invitation" : "/");
        }
      },
    });
  }

  return (
    <Gate title={m.auth_verify_title}>
      {!token && <Notice>{m.auth_link_invalid}</Notice>}
      {verify.data === "sign-in-required" && (
        <>
          <Notice>{m.auth_verify_sign_in}</Notice>
          <Link to="/sign-in" search={{ next: pendingInvitation() ? "/accept-invitation" : "/" }}>
            {m.auth_sign_in_title}
          </Link>
        </>
      )}
      {token && verify.data !== "sign-in-required" && (
        <>
          <ProblemAlert error={verify.error} />
          <Button variant="primary" size="lg" block pending={verify.isPending} onClick={() => confirm(token)}>
            {m.auth_verify_submit}
          </Button>
        </>
      )}
    </Gate>
  );
}
