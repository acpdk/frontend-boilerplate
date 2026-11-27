import type { FormEvent } from "react";
import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { TextField } from "#src/core/ui/Field.tsx";
import { field } from "#src/core/ui/form.ts";
import { Group } from "#src/core/ui/Group.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { toast } from "#src/core/ui/Toast.tsx";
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
      {
        onSuccess: () => {
          form.reset();
          toast(m.security_password_changed);
        },
      },
    );
  }

  return (
    <Group title={m.security_password_title} description={m.security_password_description}>
      <form className="stack" onSubmit={submit}>
        <TextField label={m.security_current_password} name="current" type="password" autoComplete="current-password" />
        <TextField
          label={m.auth_new_password}
          name="password"
          type="password"
          autoComplete="new-password"
          description={m.auth_password_rules}
          minLength={8}
          required
        />
        <ProblemAlert error={change.error} messages={{ unauthenticated: m.security_current_password_wrong }} />
        <div>
          <Button type="submit" pending={change.isPending}>
            {m.auth_save_password}
          </Button>
        </div>
      </form>
    </Group>
  );
}
