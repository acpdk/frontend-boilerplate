import { useSuspenseQuery } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { Form } from "react-aria-components";
import { formatDateTime } from "#src/core/i18n/format.ts";
import { m } from "#src/core/i18n/messages.ts";
import { meQuery } from "#src/core/session/queries.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { ConfirmButton } from "#src/core/ui/ConfirmButton.tsx";
import { field } from "#src/core/ui/form.ts";
import { Notice } from "#src/core/ui/Notice.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { Section } from "#src/core/ui/Section.tsx";
import { SelectField } from "#src/core/ui/SelectField.tsx";
import { TextField } from "#src/core/ui/TextField.tsx";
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
    <div className="flex flex-col gap-6">
      <Section title={m.org_tab_members}>
        <ul aria-label={m.org_tab_members} className="flex flex-col divide-y divide-line">
          {members.map((member) => (
            <li key={member.user_id} className="flex flex-wrap items-center justify-between gap-4 py-2">
              <div className="flex min-w-0 flex-col">
                <span className="font-medium">{member.name || member.email}</span>
                <span className="text-sm text-muted">
                  {member.email} · {m.org_joined(formatDateTime(member.joined_at))}
                </span>
              </div>
              {can(MEMBERS_MANAGE) && member.user_id !== me.id && (org.owner || member.role_id !== ownerRole) ? (
                <div className="flex items-end gap-2">
                  <SelectField
                    key={`${member.role_id}-${changeRole.isError}`}
                    label={m.org_role_of(member.name || member.email)}
                    hideLabel
                    name="role"
                    defaultValue={member.role_id}
                    options={roleOptions}
                    onChange={(roleId) => changeRole.mutate({ userId: member.user_id, roleId })}
                  />
                  <ConfirmButton
                    label={m.common_remove}
                    title={m.org_remove_member}
                    confirmLabel={m.common_remove}
                    onConfirm={() => remove.mutateAsync(member.user_id)}
                  >
                    {m.org_remove_member_confirm(member.name || member.email)}
                  </ConfirmButton>
                </div>
              ) : (
                <span className="text-sm text-muted">{member.role}</span>
              )}
            </li>
          ))}
        </ul>
        <ProblemAlert error={changeRole.error} />
      </Section>
      <InvitationsSection />
    </div>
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
    invite.mutate({ email: field(data, "email"), role_id: field(data, "role") }, { onSuccess: () => form.reset() });
  }

  return (
    <Section title={m.org_invitations_title} description={m.org_invitations_description}>
      {invitations.length > 0 && (
        <ul aria-label={m.org_invitations_title} className="flex flex-col divide-y divide-line">
          {invitations.map((invitation) => (
            <li key={invitation.id} className="flex items-center justify-between gap-4 py-2">
              <div className="flex flex-col">
                <span className="font-medium">{invitation.email}</span>
                <span className="text-sm text-muted">
                  {roleName(invitation.role_id)} · {m.org_invitation_expires(formatDateTime(invitation.expires_at))}
                </span>
              </div>
              {can(MEMBERS_INVITE) && (
                <Button variant="secondary" onPress={() => revoke.mutate(invitation.id)}>
                  {m.org_invitation_revoke}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      <ProblemAlert error={revoke.error} />
      {can(MEMBERS_INVITE) && (
        <Form onSubmit={submit} className="flex max-w-sm flex-col gap-4">
          <TextField label={m.auth_email} name="email" type="email" isRequired />
          <SelectField
            label={m.org_role}
            name="role"
            defaultValue={assignable.find((role) => role.builtin === "member")?.id}
            options={assignable.map((role) => ({ value: role.id, label: role.name }))}
          />
          <ProblemAlert error={invite.error} />
          {invite.isSuccess && <Notice>{m.org_invitation_sent}</Notice>}
          <Button type="submit" isPending={invite.isPending}>
            {m.org_invite}
          </Button>
        </Form>
      )}
    </Section>
  );
}
