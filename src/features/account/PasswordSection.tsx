import type { FormEvent } from "react";
import { Form } from "react-aria-components";
import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { field } from "#src/core/ui/form.ts";
import { Notice } from "#src/core/ui/Notice.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { Section } from "#src/core/ui/Section.tsx";
import { TextField } from "#src/core/ui/TextField.tsx";
import { useChangePassword } from "./queries.ts";

export function PasswordSection() {
  const change = useChangePassword();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const current = field(data, "current");
    change.mutate(
      { new_password: field(data, "password"), ...(current ? { current_password: current } : {}) },
      { onSuccess: () => form.reset() },
    );
  }

  return (
    <Section title={m.security_password_title} description={m.security_password_description}>
      <Form onSubmit={submit} className="flex max-w-sm flex-col gap-4">
        <TextField label={m.security_current_password} name="current" type="password" autoComplete="current-password" />
        <TextField
          label={m.auth_new_password}
          name="password"
          type="password"
          autoComplete="new-password"
          description={m.auth_password_rules}
          minLength={8}
          isRequired
        />
        <ProblemAlert error={change.error} messages={{ unauthenticated: m.security_current_password_wrong }} />
        {change.isSuccess && <Notice>{m.security_password_changed}</Notice>}
        <Button type="submit" isPending={change.isPending}>
          {m.auth_save_password}
        </Button>
      </Form>
    </Section>
  );
}
