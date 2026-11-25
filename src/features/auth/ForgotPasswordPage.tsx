import { Link } from "@tanstack/react-router";
import type { FormEvent } from "react";
import { Form } from "react-aria-components";
import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { field } from "#src/core/ui/form.ts";
import { Notice } from "#src/core/ui/Notice.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { TextField } from "#src/core/ui/TextField.tsx";
import { AuthLayout } from "./AuthLayout.tsx";
import { useForgotPassword } from "./queries.ts";

export function ForgotPasswordPage() {
  const forgot = useForgotPassword();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    forgot.mutate(field(new FormData(event.currentTarget), "email"));
  }

  return (
    <AuthLayout
      title={m.auth_forgot_title}
      footer={
        <Link to="/sign-in" search={{ next: "/" }} className="underline">
          {m.auth_back_to_sign_in}
        </Link>
      }
    >
      {forgot.isSuccess ? (
        <Notice>{m.auth_forgot_sent}</Notice>
      ) : (
        <Form onSubmit={submit} className="flex flex-col gap-4">
          <TextField label={m.auth_email} name="email" type="email" autoComplete="email" isRequired />
          <ProblemAlert error={forgot.error} />
          <Button type="submit" isPending={forgot.isPending}>
            {m.auth_send_link}
          </Button>
        </Form>
      )}
    </AuthLayout>
  );
}
