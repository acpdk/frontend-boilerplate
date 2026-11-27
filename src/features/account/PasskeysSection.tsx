import { useSuspenseQuery } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { formatDateTime } from "#src/core/i18n/format.ts";
import { m } from "#src/core/i18n/messages.ts";
import { passkeysSupported } from "#src/core/passkeys/webauthn.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { ConfirmButton } from "#src/core/ui/ConfirmButton.tsx";
import { TextField } from "#src/core/ui/Field.tsx";
import { field } from "#src/core/ui/form.ts";
import { Group, Row } from "#src/core/ui/Group.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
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
    <Group title={m.security_passkeys_title} description={m.security_passkeys_description}>
      {passkeys.length > 0 && (
        <ul className="list" aria-label={m.security_passkeys_title}>
          {passkeys.map((passkey) => (
            <Row
              key={passkey.id}
              title={passkey.name}
              sub={
                passkey.last_used_at
                  ? m.security_last_used(formatDateTime(passkey.last_used_at))
                  : m.security_added(formatDateTime(passkey.created_at))
              }
            >
              <ConfirmButton
                label={m.common_remove}
                title={m.security_passkey_remove(passkey.name)}
                confirmLabel={m.common_remove}
                onConfirm={() => remove.mutateAsync(passkey.id)}
              >
                {m.security_passkey_remove_confirm}
              </ConfirmButton>
            </Row>
          ))}
        </ul>
      )}
      {passkeysSupported() && (
        <form className="stack" onSubmit={submit}>
          <TextField label={m.security_passkey_name} name="name" defaultValue={m.security_passkey_default_name} />
          <ProblemAlert error={add.error} />
          <div>
            <Button type="submit" pending={add.isPending}>
              {m.security_passkey_add}
            </Button>
          </div>
        </form>
      )}
    </Group>
  );
}
