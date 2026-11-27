import { Link } from "@tanstack/react-router";
import type { FormEvent } from "react";
import { locale, m } from "#src/core/i18n/messages.ts";
import { Notice } from "#src/core/ui/Banner.tsx";
import { Button } from "#src/core/ui/Button.tsx";
import { TextField } from "#src/core/ui/Field.tsx";
import { field } from "#src/core/ui/form.ts";
import { Gate } from "#src/core/ui/Gate.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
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
    <Gate
      title={m.auth_sign_up_title}
      footer={
        <Link to="/sign-in" search={{ next: "/" }}>
          {m.auth_have_account}
        </Link>
      }
    >
      {signUp.isSuccess ? (
        <Notice>{m.auth_check_inbox}</Notice>
      ) : (
        <form className="stack" onSubmit={submit}>
          <TextField label={m.auth_name} name="name" autoComplete="name" required />
          <TextField label={m.auth_email} name="email" type="email" autoComplete="email" required />
          <TextField
            label={m.auth_password}
            name="password"
            type="password"
            autoComplete="new-password"
            description={m.auth_password_rules}
            minLength={15}
            required
          />
          <ProblemAlert error={signUp.error} />
          <Button variant="primary" size="lg" block type="submit" pending={signUp.isPending}>
            {m.auth_sign_up_submit}
          </Button>
        </form>
      )}
    </Gate>
  );
}
