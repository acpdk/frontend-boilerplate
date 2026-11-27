import { useSuspenseQuery } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { formatDateTime } from "#src/core/i18n/format.ts";
import { m } from "#src/core/i18n/messages.ts";
import { Notice } from "#src/core/ui/Banner.tsx";
import { Button } from "#src/core/ui/Button.tsx";
import { ConfirmButton } from "#src/core/ui/ConfirmButton.tsx";
import { copyText } from "#src/core/ui/copy.ts";
import { Empty } from "#src/core/ui/Empty.tsx";
import { CheckList, SelectField, TextField } from "#src/core/ui/Field.tsx";
import { field, values } from "#src/core/ui/form.ts";
import { Group, Row } from "#src/core/ui/Group.tsx";
import { Page } from "#src/core/ui/Page.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { permissionOptions } from "./permission-options.ts";
import { useOrg } from "./permissions.ts";
import { apiKeysQuery, useCreateApiKey, useRevokeApiKey } from "./queries.ts";

const lifetimes = ["30", "90", "365", ""] as const;

export function ApiKeysPage() {
  const { org } = useOrg();
  const { data: keys } = useSuspenseQuery(apiKeysQuery(org.id));
  const create = useCreateApiKey(org.id);
  const revoke = useRevokeApiKey(org.id);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const days = Number(field(data, "lifetime"));
    create.mutate(
      {
        name: field(data, "name"),
        permissions: values(data, "permissions"),
        ...(days > 0 ? { expires_in_days: days } : {}),
      },
      { onSuccess: () => form.reset() },
    );
  }

  return (
    <Page title={m.org_tab_api_keys} parent="/settings">
      <p className="page-lead">{m.org_api_keys_description}</p>
      {keys.length === 0 ? (
        <Empty title={m.org_api_keys_empty} />
      ) : (
        <ul aria-label={m.org_tab_api_keys} className="list">
          {keys.map((key) => (
            <Row
              key={key.id}
              title={key.name}
              sub={`${
                key.last_used_at
                  ? m.security_last_used(formatDateTime(key.last_used_at))
                  : m.security_added(formatDateTime(key.created_at))
              }${key.expires_at ? ` · ${m.org_api_key_expires(formatDateTime(key.expires_at))}` : ""}`}
            >
              <ConfirmButton
                label={m.org_api_key_revoke}
                title={m.org_api_key_revoke_title(key.name)}
                confirmLabel={m.org_api_key_revoke}
                onConfirm={() => revoke.mutateAsync(key.id)}
              >
                {m.org_api_key_revoke_confirm}
              </ConfirmButton>
            </Row>
          ))}
        </ul>
      )}
      <Group title={m.org_api_key_create}>
        {create.data && (
          <div className="stack">
            <Notice tone="warn">{m.org_api_key_created}</Notice>
            <figure className="field">
              <figcaption className="label">{m.org_api_key_secret}</figcaption>
              <code className="code-text">{create.data.key}</code>
            </figure>
            <div>
              <Button onClick={() => copyText(create.data.key)}>{m.common_copy}</Button>
            </div>
          </div>
        )}
        <form className="stack" onSubmit={submit}>
          <TextField label={m.org_api_key_name} name="name" required />
          <CheckList label={m.org_permissions} name="permissions" options={permissionOptions(org.permissions)} />
          <SelectField
            label={m.org_api_key_lifetime}
            name="lifetime"
            defaultValue="90"
            options={lifetimes.map((days) => ({ value: days, label: days ? m.org_days(Number(days)) : m.org_never }))}
          />
          <ProblemAlert error={create.error} />
          <div>
            <Button variant="primary" type="submit" pending={create.isPending}>
              {m.org_api_key_create}
            </Button>
          </div>
        </form>
      </Group>
    </Page>
  );
}
