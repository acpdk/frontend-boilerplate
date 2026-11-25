import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { Form } from "react-aria-components";
import { m } from "#src/core/i18n/messages.ts";
import { meQuery } from "#src/core/session/queries.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { CheckboxList } from "#src/core/ui/CheckboxList.tsx";
import { ConfirmButton } from "#src/core/ui/ConfirmButton.tsx";
import { field } from "#src/core/ui/form.ts";
import { Notice } from "#src/core/ui/Notice.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { Section } from "#src/core/ui/Section.tsx";
import { SelectField } from "#src/core/ui/SelectField.tsx";
import { TextField } from "#src/core/ui/TextField.tsx";
import { MEMBERS_READ, ORG_UPDATE, useOrg } from "./permissions.ts";
import { membersQuery, rolesQuery, useDeleteOrg, useRemoveMember, useTransferOrg, useUpdateOrg } from "./queries.ts";

export function GeneralPage() {
  const { org, can } = useOrg();
  const update = useUpdateOrg(org.id);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const security = form.getAll("security");
    update.mutate({
      name: field(form, "name"),
      require_mfa: security.includes("require_mfa"),
      require_device_bound_admins: security.includes("require_device_bound_admins"),
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <Section title={m.org_tab_general}>
        <Form onSubmit={submit} className="flex max-w-sm flex-col gap-4">
          <TextField
            label={m.org_name}
            name="name"
            defaultValue={org.name}
            maxLength={100}
            isRequired
            isReadOnly={!can(ORG_UPDATE)}
          />
          <CheckboxList
            label={m.org_security}
            name="security"
            isDisabled={!can(ORG_UPDATE)}
            defaultValue={[
              ...(org.require_mfa ? ["require_mfa"] : []),
              ...(org.require_device_bound_admins ? ["require_device_bound_admins"] : []),
            ]}
            options={[
              { value: "require_mfa", label: m.org_require_mfa },
              { value: "require_device_bound_admins", label: m.org_require_device_bound },
            ]}
          />
          <ProblemAlert error={update.error} />
          {update.isSuccess && <Notice>{m.common_saved}</Notice>}
          {can(ORG_UPDATE) && (
            <Button type="submit" isPending={update.isPending}>
              {m.common_save}
            </Button>
          )}
        </Form>
      </Section>
      {!org.personal && <DangerZone />}
    </div>
  );
}

function DangerZone() {
  const router = useRouter();
  const { org, can } = useOrg();
  const { data: me } = useSuspenseQuery(meQuery);
  const enabled = org.owner && can(MEMBERS_READ);
  const { data: members = [] } = useQuery({ ...membersQuery(org.id), enabled });
  const { data: roles = [] } = useQuery({ ...rolesQuery(org.id), enabled });
  const adminRole = roles.find((role) => role.builtin === "admin")?.id;
  const leave = useRemoveMember(org.id);
  const remove = useDeleteOrg(org.id);
  const transfer = useTransferOrg(org.id);
  const admins = members.filter((member) => member.role_id === adminRole);
  const [chosenHeir, setHeir] = useState<string>();
  const heir = chosenHeir ?? admins[0]?.user_id;
  const home = () => router.navigate({ to: "/" });

  return (
    <Section title={m.org_danger_title}>
      {org.owner ? (
        <>
          {admins.length > 0 ? (
            <div className="flex flex-wrap items-end gap-2">
              <SelectField
                label={m.org_transfer_to}
                name="heir"
                options={admins.map((admin) => ({ value: admin.user_id, label: `${admin.name} (${admin.email})` }))}
                onChange={setHeir}
              />
              <ConfirmButton
                label={m.org_transfer}
                title={m.org_transfer}
                confirmLabel={m.org_transfer}
                onConfirm={() => transfer.mutateAsync(heir ?? "")}
              >
                {m.org_transfer_confirm}
              </ConfirmButton>
            </div>
          ) : (
            <p className="text-sm text-muted">{m.org_transfer_needs_admin}</p>
          )}
          <div>
            <ConfirmButton
              label={m.org_delete}
              title={m.org_delete}
              confirmLabel={m.org_delete}
              onConfirm={() => remove.mutateAsync().then(home)}
            >
              {m.org_delete_confirm(org.name)}
            </ConfirmButton>
          </div>
        </>
      ) : (
        <div>
          <ConfirmButton
            label={m.org_leave}
            title={m.org_leave}
            confirmLabel={m.org_leave}
            onConfirm={() => leave.mutateAsync(me.id).then(home)}
          >
            {m.org_leave_confirm(org.name)}
          </ConfirmButton>
        </div>
      )}
    </Section>
  );
}
