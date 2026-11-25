import { useRouter } from "@tanstack/react-router";
import type { FormEvent } from "react";
import { Form } from "react-aria-components";
import { isProblem } from "#src/core/api/problem.ts";
import { m } from "#src/core/i18n/messages.ts";
import { Alert } from "#src/core/ui/Alert.tsx";
import { Button } from "#src/core/ui/Button.tsx";
import { field } from "#src/core/ui/form.ts";
import { TextField } from "#src/core/ui/TextField.tsx";
import { useSignIn } from "./queries.ts";

export function SignInPage({ next }: { next: string }) {
  const router = useRouter();
  const signIn = useSignIn();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    signIn.mutate(
      { email: field(form, "email"), password: field(form, "password") },
      { onSuccess: ({ mfaRequired }) => mfaRequired || router.history.push(next) },
    );
  }

  return (
    <main className="mx-auto flex max-w-sm flex-col gap-6 p-8">
      <h1 className="text-2xl font-semibold">{m.auth_sign_in_title}</h1>
      <Form onSubmit={submit} className="flex flex-col gap-4">
        <TextField label={m.auth_sign_in_email} name="email" type="email" autoComplete="username webauthn" isRequired />
        <TextField
          label={m.auth_sign_in_password}
          name="password"
          type="password"
          autoComplete="current-password"
          isRequired
        />
        {signIn.error && <Alert>{signInError(signIn.error)}</Alert>}
        {signIn.data?.mfaRequired && <Alert>{m.auth_sign_in_second_factor}</Alert>}
        <Button type="submit" isPending={signIn.isPending}>
          {m.auth_sign_in_submit}
        </Button>
      </Form>
    </main>
  );
}

function signInError(error: Error): string {
  if (isProblem(error, "unauthenticated")) {
    return m.auth_sign_in_failed;
  }
  if (isProblem(error, "conflict")) {
    return m.auth_sign_in_unverified;
  }
  return error.message;
}
