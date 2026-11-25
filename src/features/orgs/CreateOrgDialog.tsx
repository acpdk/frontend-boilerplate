import { useRouter } from "@tanstack/react-router";
import type { FormEvent } from "react";
import { Form } from "react-aria-components";
import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { Dialog } from "#src/core/ui/Dialog.tsx";
import { field } from "#src/core/ui/form.ts";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { TextField } from "#src/core/ui/TextField.tsx";
import { useCreateOrg } from "./queries.ts";

export function CreateOrgDialog({ isOpen, onOpenChange }: { isOpen: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const create = useCreateOrg();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    create.mutate(field(new FormData(event.currentTarget), "name"), {
      onSuccess: (orgId) => {
        onOpenChange(false);
        void router.navigate({ to: "/o/$orgId/settings/members", params: { orgId } });
      },
    });
  }

  return (
    <Dialog title={m.org_create_title} isOpen={isOpen} onOpenChange={onOpenChange}>
      <Form onSubmit={submit} className="flex flex-col gap-4">
        <TextField label={m.org_name} name="name" maxLength={100} isRequired autoFocus />
        <ProblemAlert error={create.error} />
        <Button type="submit" isPending={create.isPending}>
          {m.org_create_submit}
        </Button>
      </Form>
    </Dialog>
  );
}
