import { useSuspenseQuery } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { m } from "#src/core/i18n/messages.ts";
import { meQuery } from "#src/core/session/queries.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { TextField } from "#src/core/ui/Field.tsx";
import { field } from "#src/core/ui/form.ts";
import { Page } from "#src/core/ui/Page.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { toast } from "#src/core/ui/Toast.tsx";
import { useUpdateProfile } from "./queries.ts";

export function ProfilePage() {
  const { data: me } = useSuspenseQuery(meQuery);
  const update = useUpdateProfile();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    update.mutate(
      { name: field(new FormData(event.currentTarget), "name") },
      { onSuccess: () => toast(m.common_saved) },
    );
  }

  return (
    <Page title={m.settings_profile} parent="/settings">
      <form className="stack" onSubmit={submit}>
        <TextField label={m.auth_name} name="name" defaultValue={me.name} autoComplete="name" required />
        <TextField label={m.auth_email} value={me.email} readOnly />
        <ProblemAlert error={update.error} />
        <div>
          <Button variant="primary" type="submit" pending={update.isPending}>
            {m.common_save}
          </Button>
        </div>
      </form>
    </Page>
  );
}
