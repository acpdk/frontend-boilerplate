import type { FormEvent } from "react";
import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { TextField } from "#src/core/ui/Field.tsx";
import { field } from "#src/core/ui/form.ts";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";

interface NewPasswordFormProps {
  onSubmit: (password: string) => void;
  error: Error | null;
  pending: boolean;
}

export function NewPasswordForm({ onSubmit, error, pending }: NewPasswordFormProps) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(field(new FormData(event.currentTarget), "password"));
  }

  return (
    <form className="stack" onSubmit={submit}>
      <TextField
        label={m.auth_new_password}
        name="password"
        type="password"
        autoComplete="new-password"
        description={m.auth_password_rules}
        minLength={8}
        required
      />
      <ProblemAlert error={error} />
      <Button variant="primary" size="lg" block type="submit" pending={pending}>
        {m.auth_save_password}
      </Button>
    </form>
  );
}
