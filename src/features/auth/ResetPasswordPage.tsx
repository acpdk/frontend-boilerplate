import { Link } from "@tanstack/react-router";
import { m } from "#src/core/i18n/messages.ts";
import { urlToken } from "#src/core/session/url-secrets.ts";
import { Notice } from "#src/core/ui/Notice.tsx";
import { AuthLayout } from "./AuthLayout.tsx";
import { NewPasswordForm } from "./NewPasswordForm.tsx";
import { useResetPassword } from "./queries.ts";

export function ResetPasswordPage() {
  const token = urlToken();
  const reset = useResetPassword();

  return (
    <AuthLayout
      title={m.auth_reset_title}
      footer={
        <Link to="/sign-in" search={{ next: "/" }} className="underline">
          {m.auth_back_to_sign_in}
        </Link>
      }
    >
      {!token && <Notice>{m.auth_link_invalid}</Notice>}
      {token && reset.isSuccess && <Notice>{m.auth_reset_done}</Notice>}
      {token && !reset.isSuccess && (
        <NewPasswordForm
          onSubmit={(password) => reset.mutate({ token, password })}
          error={reset.error}
          isPending={reset.isPending}
        />
      )}
    </AuthLayout>
  );
}
