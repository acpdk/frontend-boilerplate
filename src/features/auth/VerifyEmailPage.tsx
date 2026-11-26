import { Link, useRouter } from "@tanstack/react-router";
import { m } from "#src/core/i18n/messages.ts";
import { urlToken } from "#src/core/session/url-secrets.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { Notice } from "#src/core/ui/Notice.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { pendingInvitation } from "../orgs/pending-invitation.ts";
import { AuthLayout } from "./AuthLayout.tsx";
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
    <AuthLayout title={m.auth_verify_title}>
      {!token && <Notice>{m.auth_link_invalid}</Notice>}
      {verify.data === "sign-in-required" && (
        <>
          <Notice>{m.auth_verify_sign_in}</Notice>
          <Link to="/sign-in" search={{ next: pendingInvitation() ? "/accept-invitation" : "/" }} className="underline">
            {m.auth_sign_in_title}
          </Link>
        </>
      )}
      {token && verify.data !== "sign-in-required" && (
        <>
          <ProblemAlert error={verify.error} />
          <Button isPending={verify.isPending} onPress={() => confirm(token)}>
            {m.auth_verify_submit}
          </Button>
        </>
      )}
    </AuthLayout>
  );
}
