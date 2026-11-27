import { useSuspenseQuery } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import type { FormEvent } from "react";
import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { CheckList, TextField } from "#src/core/ui/Field.tsx";
import { field, values } from "#src/core/ui/form.ts";
import { Page, useBack } from "#src/core/ui/Page.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { permissionOptions } from "./permission-options.ts";
import { useOrg } from "./permissions.ts";
import { rolesQuery, useSaveRole } from "./queries.ts";

export function RolePage({ roleId }: { roleId: string }) {
  const { org } = useOrg();
  const back = useBack(`/o/${org.id}/settings/roles`);
  const { data: roles } = useSuspenseQuery(rolesQuery(org.id));
  const save = useSaveRole(org.id);
  const role = roles.find((candidate) => candidate.id === roleId && !candidate.builtin);
  const permissions = roles.find((candidate) => candidate.builtin === "owner")?.permissions ?? org.permissions;
  if (roleId !== "new" && !role) {
    throw notFound();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save.mutate(
      { ...(role ? { id: role.id } : {}), name: field(form, "name"), permissions: values(form, "permissions") },
      { onSuccess: back },
    );
  }

  return (
    <Page title={role ? m.org_role_edit : m.org_role_create} parent={`/o/${org.id}/settings/roles`}>
      <form className="stack" onSubmit={submit}>
        <TextField label={m.org_role_name} name="name" defaultValue={role?.name ?? ""} required />
        <CheckList
          label={m.org_permissions}
          name="permissions"
          defaultValue={role?.permissions}
          options={permissionOptions(permissions)}
        />
        <ProblemAlert error={save.error} />
        <div>
          <Button variant="primary" type="submit" pending={save.isPending}>
            {m.common_save}
          </Button>
        </div>
      </form>
    </Page>
  );
}
