import { useRouter } from "@tanstack/react-router";
import { type FormEvent, useId } from "react";
import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { Dialog } from "#src/core/ui/Dialog.tsx";
import { TextField } from "#src/core/ui/Field.tsx";
import { field } from "#src/core/ui/form.ts";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { useCreateOrg } from "./queries.ts";

export function CreateOrgDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const create = useCreateOrg();
  const form = useId();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    create.mutate(field(new FormData(event.currentTarget), "name"), {
      onSuccess: (orgId) => {
        onClose();
        void router.navigate({ to: "/o/$orgId/settings/members", params: { orgId } });
      },
    });
  }

  return (
    <Dialog
      title={m.org_create_title}
      onClose={onClose}
      actions={
        <>
          <Button onClick={onClose}>{m.common_cancel}</Button>
          <Button variant="primary" type="submit" form={form} pending={create.isPending}>
            {m.org_create_submit}
          </Button>
        </>
      }
    >
      <form id={form} className="stack" onSubmit={submit}>
        <TextField label={m.org_name} name="name" maxLength={100} required />
        <ProblemAlert error={create.error} />
      </form>
    </Dialog>
  );
}
