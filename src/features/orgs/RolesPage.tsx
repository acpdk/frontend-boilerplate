import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { m } from "#src/core/i18n/messages.ts";
import { ConfirmButton } from "#src/core/ui/ConfirmButton.tsx";
import { Group, Row } from "#src/core/ui/Group.tsx";
import { Page } from "#src/core/ui/Page.tsx";
import { permissionOptions } from "./permission-options.ts";
import { ROLES_MANAGE, useOrg } from "./permissions.ts";
import { rolesQuery, useDeleteRole } from "./queries.ts";

export function RolesPage() {
  const { org, can } = useOrg();
  const { data: roles } = useSuspenseQuery(rolesQuery(org.id));
  const remove = useDeleteRole(org.id);
  const allPermissions = roles.find((role) => role.builtin === "owner")?.permissions ?? org.permissions;
  const labels = new Map(permissionOptions(allPermissions).map((option) => [option.value, option.label]));

  return (
    <Page
      title={m.org_tab_roles}
      parent="/settings"
      actions={
        can(ROLES_MANAGE) && (
          <Link
            to="/o/$orgId/settings/roles/$roleId"
            params={{ orgId: org.id, roleId: "new" }}
            className="btn btn-primary btn-sm"
          >
            {m.org_role_create}
          </Link>
        )
      }
    >
      <Group description={m.org_roles_description}>
        <ul className="list" aria-label={m.org_tab_roles}>
          {roles.map((role) => (
            <Row
              key={role.id}
              wrap
              title={
                <>
                  {role.name} {role.builtin && <span className="badge badge-plain">{m.org_role_builtin}</span>}
                </>
              }
              sub={
                role.permissions.map((permission) => labels.get(permission) ?? permission).join(", ") ||
                m.org_role_no_permissions
              }
            >
              {can(ROLES_MANAGE) && !role.builtin && (
                <>
                  <Link
                    to="/o/$orgId/settings/roles/$roleId"
                    params={{ orgId: org.id, roleId: role.id }}
                    className="btn btn-secondary btn-sm"
                  >
                    {m.common_edit}
                  </Link>
                  <ConfirmButton
                    label={m.common_remove}
                    title={m.org_role_delete_title(role.name)}
                    confirmLabel={m.org_role_delete}
                    onConfirm={() => remove.mutateAsync(role.id)}
                  >
                    {m.org_role_delete_confirm}
                  </ConfirmButton>
                </>
              )}
            </Row>
          ))}
        </ul>
      </Group>
    </Page>
  );
}
