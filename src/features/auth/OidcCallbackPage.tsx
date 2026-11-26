import { Link, useRouter } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { m } from "#src/core/i18n/messages.ts";
import { takeOidcReturn } from "#src/core/session/oidc.ts";
import { oidcCallback } from "#src/core/session/url-secrets.ts";
import { Notice } from "#src/core/ui/Notice.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { AuthLayout } from "./AuthLayout.tsx";
import { useCompleteSignIn, useOidcFinish } from "./queries.ts";

export function OidcCallbackPage({ provider }: { provider: string }) {
  const finish = useOidcFinish();
  const complete = useCompleteSignIn();
  const router = useRouter();
  const started = useRef(false);
  const callback = oidcCallback();

  useEffect(() => {
    if (callback && !started.current) {
      started.current = true;
      finish.mutate(
        { provider, ...callback },
        {
          onSuccess: (result) =>
            result === "linked" ? router.history.push(takeOidcReturn()) : complete(result, takeOidcReturn()),
        },
      );
    }
  }, [callback, provider, finish, complete, router]);

  return (
    <AuthLayout
      title={m.auth_sign_in_title}
      footer={
        <Link to="/sign-in" search={{ next: "/" }} className="underline">
          {m.auth_back_to_sign_in}
        </Link>
      }
    >
      {callback ? <ProblemAlert error={finish.error} /> : <Notice>{m.auth_link_invalid}</Notice>}
      {finish.isPending && <p className="text-muted">{m.common_loading}</p>}
    </AuthLayout>
  );
}
