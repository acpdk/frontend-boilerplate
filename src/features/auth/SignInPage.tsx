import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { Form } from "react-aria-components";
import { m } from "#src/core/i18n/messages.ts";
import { passkeysSupported } from "#src/core/passkeys/webauthn.ts";
import { providerName } from "#src/core/session/oidc.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { field } from "#src/core/ui/form.ts";
import { Notice } from "#src/core/ui/Notice.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { TextField } from "#src/core/ui/TextField.tsx";
import { AuthLayout } from "./AuthLayout.tsx";
import {
  providersQuery,
  useCompleteSignIn,
  useOidcStart,
  usePasskeySignIn,
  useRequestMagicLink,
  useSignIn,
} from "./queries.ts";

export function SignInPage({ next }: { next: string }) {
  const [byLink, setByLink] = useState(false);
  const complete = useCompleteSignIn();
  const signIn = useSignIn();
  const passkey = usePasskeySignIn();
  const magicLink = useRequestMagicLink();
  const oidc = useOidcStart();
  const { data: oidcProviders = [] } = useQuery(providersQuery);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (byLink) {
      magicLink.mutate(field(form, "email"));
    } else {
      signIn.mutate(
        { email: field(form, "email"), password: field(form, "password") },
        { onSuccess: (result) => complete(result, next) },
      );
    }
  }

  return (
    <AuthLayout
      title={m.auth_sign_in_title}
      footer={
        <>
          <Link to="/forgot-password" className="underline">
            {m.auth_forgot_password}
          </Link>
          <Link to="/sign-up" className="underline">
            {m.auth_no_account}
          </Link>
        </>
      }
    >
      {passkeysSupported() && (
        <Button onPress={() => passkey.mutate(undefined, { onSuccess: (result) => complete(result, next) })}>
          {m.auth_use_passkey}
        </Button>
      )}
      <ProblemAlert error={passkey.error} messages={{ unauthenticated: m.auth_passkey_failed }} />
      {magicLink.isSuccess ? (
        <Notice>{m.auth_check_inbox}</Notice>
      ) : (
        <Form onSubmit={submit} className="flex flex-col gap-4">
          <TextField label={m.auth_email} name="email" type="email" autoComplete="username" isRequired />
          {!byLink && (
            <TextField
              label={m.auth_password}
              name="password"
              type="password"
              autoComplete="current-password"
              isRequired
            />
          )}
          <ProblemAlert
            error={byLink ? magicLink.error : signIn.error}
            messages={{ unauthenticated: m.auth_sign_in_failed, conflict: m.auth_sign_in_unverified }}
          />
          <Button type="submit" isPending={signIn.isPending || magicLink.isPending}>
            {byLink ? m.auth_send_link : m.auth_sign_in_submit}
          </Button>
          <Button variant="secondary" onPress={() => setByLink(!byLink)}>
            {byLink ? m.auth_use_password : m.auth_use_link}
          </Button>
        </Form>
      )}
      {oidcProviders.map((provider) => (
        <Button key={provider} variant="secondary" onPress={() => oidc.mutate({ provider, next })}>
          {m.auth_continue_with(providerName(provider))}
        </Button>
      ))}
      <ProblemAlert error={oidc.error} />
    </AuthLayout>
  );
}
