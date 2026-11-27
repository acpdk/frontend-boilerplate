import { Link } from "@tanstack/react-router";
import type { FormEvent } from "react";
import { m } from "#src/core/i18n/messages.ts";
import { Notice } from "#src/core/ui/Banner.tsx";
import { Button } from "#src/core/ui/Button.tsx";
import { TextField } from "#src/core/ui/Field.tsx";
import { field } from "#src/core/ui/form.ts";
import { Gate } from "#src/core/ui/Gate.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { useForgotPassword } from "./queries.ts";

export function ForgotPasswordPage() {
  const forgot = useForgotPassword();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    forgot.mutate(field(new FormData(event.currentTarget), "email"));
  }

  return (
    <Gate
      title={m.auth_forgot_title}
      footer={
        <Link to="/sign-in" search={{ next: "/" }}>
          {m.auth_back_to_sign_in}
        </Link>
      }
    >
      {forgot.isSuccess ? (
        <Notice>{m.auth_forgot_sent}</Notice>
      ) : (
        <form className="stack" onSubmit={submit}>
          <TextField label={m.auth_email} name="email" type="email" autoComplete="email" required />
          <ProblemAlert error={forgot.error} />
          <Button variant="primary" size="lg" block type="submit" pending={forgot.isPending}>
            {m.auth_send_link}
          </Button>
        </form>
      )}
    </Gate>
  );
}
