import type { FormEvent } from "react";
import { Form } from "react-aria-components";
import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { field } from "#src/core/ui/form.ts";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { TextField } from "#src/core/ui/TextField.tsx";

interface NewPasswordFormProps {
  onSubmit: (password: string) => void;
  error: Error | null;
  isPending: boolean;
}

export function NewPasswordForm({ onSubmit, error, isPending }: NewPasswordFormProps) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(field(new FormData(event.currentTarget), "password"));
  }

  return (
    <Form onSubmit={submit} className="flex flex-col gap-4">
      <TextField
        label={m.auth_new_password}
        name="password"
        type="password"
        autoComplete="new-password"
        description={m.auth_password_rules}
        minLength={8}
        isRequired
      />
      <ProblemAlert error={error} />
      <Button type="submit" isPending={isPending}>
        {m.auth_save_password}
      </Button>
    </Form>
  );
}
