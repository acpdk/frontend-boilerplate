import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { type FormEvent, useId, useState } from "react";
import { m } from "#src/core/i18n/messages.ts";
import { meQuery } from "#src/core/session/queries.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { ConfirmButton } from "#src/core/ui/ConfirmButton.tsx";
import { CheckList, Options, TextField } from "#src/core/ui/Field.tsx";
import { field, values } from "#src/core/ui/form.ts";
import { Group, Setting } from "#src/core/ui/Group.tsx";
import { Page } from "#src/core/ui/Page.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { toast } from "#src/core/ui/Toast.tsx";
import { MEMBERS_READ, ORG_UPDATE, useOrg } from "./permissions.ts";
import { membersQuery, rolesQuery, useDeleteOrg, useRemoveMember, useTransferOrg, useUpdateOrg } from "./queries.ts";

export function GeneralPage() {
  const { org, can } = useOrg();
  const update = useUpdateOrg(org.id);
  const editable = can(ORG_UPDATE);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const security = values(form, "security");
    update.mutate(
      {
        name: field(form, "name"),
        require_mfa: security.includes("require_mfa"),
        require_device_bound_admins: security.includes("require_device_bound_admins"),
      },
      { onSuccess: () => toast(m.common_saved) },
    );
  }

  return (
    <Page title={m.org_tab_general} parent="/settings">
      <form className="stack" onSubmit={submit}>
        <TextField
          label={m.org_name}
          name="name"
          defaultValue={org.name}
          maxLength={100}
          required
          readOnly={!editable}
        />
        <CheckList
          label={m.org_security}
          name="security"
          disabled={!editable}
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
        {editable && (
          <div>
            <Button variant="primary" type="submit" pending={update.isPending}>
              {m.common_save}
            </Button>
          </div>
        )}
      </form>
      {!org.personal && <DangerZone />}
    </Page>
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
  const heirId = useId();
  const home = () => router.navigate({ to: "/" });

  return (
    <Group title={m.org_danger_title}>
      <div className="group-body">
        {org.owner ? (
          <>
            {admins.length > 0 ? (
              <Setting label={m.org_transfer_to} htmlFor={heirId}>
                <select id={heirId} value={heir} onChange={(event) => setHeir(event.target.value)}>
                  <Options
                    options={admins.map((admin) => ({ value: admin.user_id, label: `${admin.name} (${admin.email})` }))}
                  />
                </select>
              </Setting>
            ) : (
              <Setting label={m.org_transfer} hint={m.org_transfer_needs_admin} />
            )}
            {admins.length > 0 && (
              <ConfirmButton
                row
                label={m.org_transfer}
                title={m.org_transfer_title}
                confirmLabel={m.org_transfer}
                onConfirm={() => transfer.mutateAsync(heir ?? "")}
              >
                {m.org_transfer_confirm}
              </ConfirmButton>
            )}
            <ConfirmButton
              row
              label={m.org_delete}
              title={m.org_delete_title(org.name)}
              confirmLabel={m.org_delete}
              onConfirm={() => remove.mutateAsync().then(home)}
            >
              {m.org_delete_confirm}
            </ConfirmButton>
          </>
        ) : (
          <ConfirmButton
            row
            label={m.org_leave}
            title={m.org_leave_title(org.name)}
            confirmLabel={m.org_leave}
            onConfirm={() => leave.mutateAsync(me.id).then(home)}
          >
            {m.org_leave_confirm}
          </ConfirmButton>
        )}
      </div>
    </Group>
  );
}
