import { useSuspenseQuery } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { Form } from "react-aria-components";
import { formatDateTime } from "#src/core/i18n/format.ts";
import { m } from "#src/core/i18n/messages.ts";
import { passkeysSupported } from "#src/core/passkeys/webauthn.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { field } from "#src/core/ui/form.ts";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { Section } from "#src/core/ui/Section.tsx";
import { TextField } from "#src/core/ui/TextField.tsx";
import { passkeysQuery, useAddPasskey, useRemovePasskey } from "./queries.ts";

export function PasskeysSection() {
  const { data: passkeys } = useSuspenseQuery(passkeysQuery);
  const add = useAddPasskey();
  const remove = useRemovePasskey();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    add.mutate(field(new FormData(form), "name"), { onSuccess: () => form.reset() });
  }

  return (
    <Section title={m.security_passkeys_title} description={m.security_passkeys_description}>
      <ul className="flex flex-col divide-y divide-line">
        {passkeys.map((passkey) => (
          <li key={passkey.id} className="flex items-center justify-between gap-4 py-2">
            <div className="flex flex-col">
              <span className="font-medium">{passkey.name}</span>
              <span className="text-sm text-muted">
                {passkey.last_used_at
                  ? m.security_last_used(formatDateTime(passkey.last_used_at))
                  : m.security_added(formatDateTime(passkey.created_at))}
              </span>
            </div>
            <Button variant="secondary" onPress={() => remove.mutate(passkey.id)}>
              {m.common_remove}
            </Button>
          </li>
        ))}
      </ul>
      <ProblemAlert error={remove.error} />
      {passkeysSupported() && (
        <Form onSubmit={submit} className="flex max-w-sm flex-col gap-4">
          <TextField label={m.security_passkey_name} name="name" defaultValue={m.security_passkey_default_name} />
          <ProblemAlert error={add.error} />
          <Button type="submit" isPending={add.isPending}>
            {m.security_passkey_add}
          </Button>
        </Form>
      )}
    </Section>
  );
}
