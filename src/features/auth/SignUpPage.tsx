import { Link } from "@tanstack/react-router";
import type { FormEvent } from "react";
import { Form } from "react-aria-components";
import { locale, m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { field } from "#src/core/ui/form.ts";
import { Notice } from "#src/core/ui/Notice.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { TextField } from "#src/core/ui/TextField.tsx";
import { AuthLayout } from "./AuthLayout.tsx";
import { useSignUp } from "./queries.ts";

export function SignUpPage() {
  const signUp = useSignUp();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    signUp.mutate({
      name: field(form, "name"),
      email: field(form, "email"),
      password: field(form, "password"),
      locale,
    });
  }

  return (
    <AuthLayout
      title={m.auth_sign_up_title}
      footer={
        <Link to="/sign-in" search={{ next: "/" }} className="underline">
          {m.auth_have_account}
        </Link>
      }
    >
      {signUp.isSuccess ? (
        <Notice>{m.auth_check_inbox}</Notice>
      ) : (
        <Form onSubmit={submit} className="flex flex-col gap-4">
          <TextField label={m.auth_name} name="name" autoComplete="name" isRequired />
          <TextField label={m.auth_email} name="email" type="email" autoComplete="email" isRequired />
          <TextField
            label={m.auth_password}
            name="password"
            type="password"
            autoComplete="new-password"
            description={m.auth_password_rules}
            minLength={15}
            isRequired
          />
          <ProblemAlert error={signUp.error} />
          <Button type="submit" isPending={signUp.isPending}>
            {m.auth_sign_up_submit}
          </Button>
        </Form>
      )}
    </AuthLayout>
  );
}
