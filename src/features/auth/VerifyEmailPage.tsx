import { useRouter } from "@tanstack/react-router";
import { m } from "#src/core/i18n/messages.ts";
import { urlToken } from "#src/core/session/url-secrets.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { Notice } from "#src/core/ui/Notice.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { useChangePassword } from "../account/queries.ts";
import { pendingInvitation } from "../orgs/pending-invitation.ts";
import { AuthLayout } from "./AuthLayout.tsx";
import { NewPasswordForm } from "./NewPasswordForm.tsx";
import { useVerifyEmail } from "./queries.ts";

export function VerifyEmailPage() {
  const router = useRouter();
  const token = urlToken();
  const verify = useVerifyEmail();
  const setPassword = useChangePassword();
  const home = () => router.history.push(pendingInvitation() ? "/accept-invitation" : "/");

  return (
    <AuthLayout title={m.auth_verify_title}>
      {!token && <Notice>{m.auth_link_invalid}</Notice>}
      {token && verify.data === true && (
        <>
          <Notice>{m.auth_verify_password_required}</Notice>
          <NewPasswordForm
            onSubmit={(password) => setPassword.mutate({ new_password: password }, { onSuccess: home })}
            error={setPassword.error}
            isPending={setPassword.isPending}
          />
        </>
      )}
      {token && verify.data !== true && (
        <>
          <ProblemAlert error={verify.error} />
          <Button
            isPending={verify.isPending}
            onPress={() => verify.mutate(token, { onSuccess: (required) => required || home() })}
          >
            {m.auth_verify_submit}
          </Button>
        </>
      )}
    </AuthLayout>
  );
}
