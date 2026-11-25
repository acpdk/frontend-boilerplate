import { useSuspenseQuery } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { Form } from "react-aria-components";
import type { components } from "#src/core/api/schema.d.ts";
import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { CheckboxList } from "#src/core/ui/CheckboxList.tsx";
import { ConfirmButton } from "#src/core/ui/ConfirmButton.tsx";
import { Dialog } from "#src/core/ui/Dialog.tsx";
import { field } from "#src/core/ui/form.ts";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { Section } from "#src/core/ui/Section.tsx";
import { TextField } from "#src/core/ui/TextField.tsx";
import { permissionOptions } from "./permission-options.ts";
import { ROLES_MANAGE, useOrg } from "./permissions.ts";
import { rolesQuery, useDeleteRole, useSaveRole } from "./queries.ts";

type Role = components["schemas"]["Role"];

export function RolesPage() {
  const { org, can } = useOrg();
  const { data: roles } = useSuspenseQuery(rolesQuery(org.id));
  const remove = useDeleteRole(org.id);
  const [editing, setEditing] = useState<Role | "new" | undefined>();
  const allPermissions = roles.find((role) => role.builtin === "owner")?.permissions ?? org.permissions;
  const labels = new Map(permissionOptions(allPermissions).map((option) => [option.value, option.label]));

  return (
    <Section title={m.org_tab_roles} description={m.org_roles_description}>
      <ul className="flex flex-col divide-y divide-line">
        {roles.map((role) => (
          <li key={role.id} className="flex flex-wrap items-center justify-between gap-4 py-3">
            <div className="flex min-w-0 flex-col gap-1">
              <span className="font-medium">
                {role.name}
                {role.builtin && <span className="ml-2 text-xs text-muted">{m.org_role_builtin}</span>}
              </span>
              <span className="text-sm text-muted">
                {role.permissions.map((permission) => labels.get(permission) ?? permission).join(", ") ||
                  m.org_role_no_permissions}
              </span>
            </div>
            {can(ROLES_MANAGE) && !role.builtin && (
              <div className="flex gap-2">
                <Button variant="secondary" onPress={() => setEditing(role)}>
                  {m.common_edit}
                </Button>
                <ConfirmButton
                  label={m.common_remove}
                  title={m.org_role_delete}
                  confirmLabel={m.common_remove}
                  onConfirm={() => remove.mutateAsync(role.id)}
                >
                  {m.org_role_delete_confirm(role.name)}
                </ConfirmButton>
              </div>
            )}
          </li>
        ))}
      </ul>
      {can(ROLES_MANAGE) && (
        <div>
          <Button onPress={() => setEditing("new")}>{m.org_role_create}</Button>
        </div>
      )}
      {editing && (
        <RoleDialog
          role={editing === "new" ? undefined : editing}
          permissions={allPermissions}
          onClose={() => setEditing(undefined)}
        />
      )}
    </Section>
  );
}

function RoleDialog({
  role,
  permissions,
  onClose,
}: {
  role: Role | undefined;
  permissions: string[];
  onClose: () => void;
}) {
  const { org } = useOrg();
  const save = useSaveRole(org.id);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save.mutate(
      {
        ...(role ? { id: role.id } : {}),
        name: field(form, "name"),
        permissions: form.getAll("permissions").filter((value) => typeof value === "string"),
      },
      { onSuccess: onClose },
    );
  }

  return (
    <Dialog title={role ? m.org_role_edit : m.org_role_create} isOpen onOpenChange={onClose}>
      <Form onSubmit={submit} className="flex flex-col gap-4">
        <TextField label={m.org_role_name} name="name" defaultValue={role?.name ?? ""} isRequired autoFocus />
        <CheckboxList
          label={m.org_permissions}
          name="permissions"
          defaultValue={role?.permissions}
          options={permissionOptions(permissions)}
        />
        <ProblemAlert error={save.error} />
        <Button type="submit" isPending={save.isPending}>
          {m.common_save}
        </Button>
      </Form>
    </Dialog>
  );
}
