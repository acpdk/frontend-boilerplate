import { Link } from "@tanstack/react-router";
import { m } from "#src/core/i18n/messages.ts";
import { urlToken } from "#src/core/session/url-secrets.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { Notice } from "#src/core/ui/Notice.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { AuthLayout } from "./AuthLayout.tsx";
import { useCompleteSignIn, useVerifyMagicLink } from "./queries.ts";

export function MagicLinkPage() {
  const token = urlToken();
  const verify = useVerifyMagicLink();
  const complete = useCompleteSignIn();

  return (
    <AuthLayout
      title={m.auth_sign_in_title}
      footer={
        <Link to="/sign-in" search={{ next: "/" }} className="underline">
          {m.auth_back_to_sign_in}
        </Link>
      }
    >
      {token ? (
        <>
          <ProblemAlert error={verify.error} messages={{ unauthenticated: m.auth_magic_link_other_browser }} />
          <Button
            isPending={verify.isPending}
            onPress={() => verify.mutate(token, { onSuccess: (result) => complete(result, "/") })}
          >
            {m.auth_sign_in_submit}
          </Button>
        </>
      ) : (
        <Notice>{m.auth_link_invalid}</Notice>
      )}
    </AuthLayout>
  );
}
