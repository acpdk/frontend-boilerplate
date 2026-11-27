import { Link } from "@tanstack/react-router";
import { m } from "#src/core/i18n/messages.ts";
import { urlToken } from "#src/core/session/url-secrets.ts";
import { Notice } from "#src/core/ui/Banner.tsx";
import { Button } from "#src/core/ui/Button.tsx";
import { Gate } from "#src/core/ui/Gate.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { useCompleteSignIn, useVerifyMagicLink } from "./queries.ts";

export function MagicLinkPage() {
  const token = urlToken();
  const verify = useVerifyMagicLink();
  const complete = useCompleteSignIn();

  return (
    <Gate
      title={m.auth_sign_in_title}
      footer={
        <Link to="/sign-in" search={{ next: "/" }}>
          {m.auth_back_to_sign_in}
        </Link>
      }
    >
      {token ? (
        <>
          <ProblemAlert error={verify.error} messages={{ unauthenticated: m.auth_magic_link_other_browser }} />
          <Button
            variant="primary"
            size="lg"
            block
            pending={verify.isPending}
            onClick={() => verify.mutate(token, { onSuccess: (result) => complete(result, "/") })}
          >
            {m.auth_sign_in_submit}
          </Button>
        </>
      ) : (
        <Notice>{m.auth_link_invalid}</Notice>
      )}
    </Gate>
  );
}
