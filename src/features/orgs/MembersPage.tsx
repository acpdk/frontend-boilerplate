import { useSuspenseQuery } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { formatDateTime } from "#src/core/i18n/format.ts";
import { m } from "#src/core/i18n/messages.ts";
import { meQuery } from "#src/core/session/queries.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { ChooseButton } from "#src/core/ui/Choose.tsx";
import { ConfirmButton } from "#src/core/ui/ConfirmButton.tsx";
import { SelectField, TextField } from "#src/core/ui/Field.tsx";
import { field } from "#src/core/ui/form.ts";
import { Group, Row } from "#src/core/ui/Group.tsx";
import { Page } from "#src/core/ui/Page.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { toast } from "#src/core/ui/Toast.tsx";
import { MEMBERS_INVITE, MEMBERS_MANAGE, useOrg } from "./permissions.ts";
import {
  invitationsQuery,
  membersQuery,
  rolesQuery,
  useChangeRole,
  useInvite,
  useRemoveMember,
  useRevokeInvitation,
} from "./queries.ts";

export function MembersPage() {
  const { org, can } = useOrg();
  const { data: me } = useSuspenseQuery(meQuery);
  const { data: members } = useSuspenseQuery(membersQuery(org.id));
  const { data: roles } = useSuspenseQuery(rolesQuery(org.id));
  const changeRole = useChangeRole(org.id);
  const remove = useRemoveMember(org.id);
  const ownerRole = roles.find((role) => role.builtin === "owner")?.id;
  const roleOptions = roles
    .filter((role) => org.owner || role.builtin !== "owner")
    .map((role) => ({ value: role.id, label: role.name }));

  return (
    <Page title={m.org_tab_members} parent="/settings">
      <Group>
        <ul aria-label={m.org_tab_members} className="list">
          {members.map((member) => (
            <Row
              key={member.user_id}
              title={member.name || member.email}
              sub={`${member.email} · ${m.org_joined(formatDateTime(member.joined_at))}`}
            >
              {can(MEMBERS_MANAGE) && member.user_id !== me.id && (org.owner || member.role_id !== ownerRole) ? (
                <>
                  <ChooseButton
                    label={m.org_role_of(member.name || member.email)}
                    value={member.role_id}
                    options={roleOptions}
                    onChoose={(roleId) => changeRole.mutate({ userId: member.user_id, roleId })}
                  />
                  <ConfirmButton
                    label={m.common_remove}
                    title={m.org_remove_member_title(member.name || member.email)}
                    confirmLabel={m.common_remove}
                    onConfirm={() => remove.mutateAsync(member.user_id)}
                  >
                    {m.org_remove_member_confirm}
                  </ConfirmButton>
                </>
              ) : (
                <span className="badge badge-plain">{member.role}</span>
              )}
            </Row>
          ))}
        </ul>
        <ProblemAlert error={changeRole.error} />
      </Group>
      <InvitationsSection />
    </Page>
  );
}

function InvitationsSection() {
  const { org, can } = useOrg();
  const { data: invitations } = useSuspenseQuery(invitationsQuery(org.id));
  const { data: roles } = useSuspenseQuery(rolesQuery(org.id));
  const invite = useInvite(org.id);
  const revoke = useRevokeInvitation(org.id);
  const roleName = (id: string) => roles.find((role) => role.id === id)?.name ?? "";
  const assignable = roles.filter((role) => role.builtin !== "owner");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    invite.mutate(
      { email: field(data, "email"), role_id: field(data, "role") },
      {
        onSuccess: () => {
          form.reset();
          toast(m.org_invitation_sent);
        },
      },
    );
  }

  return (
    <Group title={m.org_invitations_title} description={m.org_invitations_description}>
      {invitations.length > 0 && (
        <ul aria-label={m.org_invitations_title} className="list">
          {invitations.map((invitation) => (
            <Row
              key={invitation.id}
              title={invitation.email}
              sub={`${roleName(invitation.role_id)} · ${m.org_invitation_expires(formatDateTime(invitation.expires_at))}`}
            >
              {can(MEMBERS_INVITE) && (
                <Button variant="danger" size="sm" onClick={() => revoke.mutate(invitation.id)}>
                  {m.org_invitation_revoke}
                </Button>
              )}
            </Row>
          ))}
        </ul>
      )}
      <ProblemAlert error={revoke.error} />
      {can(MEMBERS_INVITE) && (
        <form className="stack" onSubmit={submit}>
          <TextField label={m.auth_email} name="email" type="email" required />
          <SelectField
            label={m.org_role}
            name="role"
            defaultValue={assignable.find((role) => role.builtin === "member")?.id}
            options={assignable.map((role) => ({ value: role.id, label: role.name }))}
          />
          <ProblemAlert error={invite.error} />
          <div>
            <Button variant="primary" type="submit" pending={invite.isPending}>
              {m.org_invite}
            </Button>
          </div>
        </form>
      )}
    </Group>
  );
}
