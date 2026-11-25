import { useSuspenseQuery } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { Form } from "react-aria-components";
import { formatDateTime } from "#src/core/i18n/format.ts";
import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { CheckboxList } from "#src/core/ui/CheckboxList.tsx";
import { ConfirmButton } from "#src/core/ui/ConfirmButton.tsx";
import { field } from "#src/core/ui/form.ts";
import { Notice } from "#src/core/ui/Notice.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { Section } from "#src/core/ui/Section.tsx";
import { SelectField } from "#src/core/ui/SelectField.tsx";
import { TextField } from "#src/core/ui/TextField.tsx";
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
        permissions: data.getAll("permissions").filter((value) => typeof value === "string"),
        ...(days > 0 ? { expires_in_days: days } : {}),
      },
      { onSuccess: () => form.reset() },
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Section title={m.org_tab_api_keys} description={m.org_api_keys_description}>
        {keys.length === 0 && <p className="text-sm text-muted">{m.org_api_keys_empty}</p>}
        <ul aria-label={m.org_tab_api_keys} className="flex flex-col divide-y divide-line">
          {keys.map((key) => (
            <li key={key.id} className="flex items-center justify-between gap-4 py-2">
              <div className="flex flex-col">
                <span className="font-medium">{key.name}</span>
                <span className="text-sm text-muted">
                  {key.last_used_at
                    ? m.security_last_used(formatDateTime(key.last_used_at))
                    : m.security_added(formatDateTime(key.created_at))}
                  {key.expires_at && ` · ${m.org_api_key_expires(formatDateTime(key.expires_at))}`}
                </span>
              </div>
              <ConfirmButton
                label={m.org_api_key_revoke}
                title={m.org_api_key_revoke}
                confirmLabel={m.org_api_key_revoke}
                onConfirm={() => revoke.mutateAsync(key.id)}
              >
                {m.org_api_key_revoke_confirm(key.name)}
              </ConfirmButton>
            </li>
          ))}
        </ul>
      </Section>
      <Section title={m.org_api_key_create}>
        {create.data && (
          <div className="flex flex-col gap-2">
            <Notice>{m.org_api_key_created}</Notice>
            <figure>
              <figcaption className="sr-only">{m.org_api_key_secret}</figcaption>
              <code className="block break-all rounded-md border border-line p-3 font-mono text-sm">
                {create.data.key}
              </code>
            </figure>
            <div>
              <Button variant="secondary" onPress={() => navigator.clipboard.writeText(create.data.key)}>
                {m.common_copy}
              </Button>
            </div>
          </div>
        )}
        <Form onSubmit={submit} className="flex max-w-sm flex-col gap-4">
          <TextField label={m.org_api_key_name} name="name" isRequired />
          <CheckboxList label={m.org_permissions} name="permissions" options={permissionOptions(org.permissions)} />
          <SelectField
            label={m.org_api_key_lifetime}
            name="lifetime"
            defaultValue="90"
            options={lifetimes.map((days) => ({ value: days, label: days ? m.org_days(Number(days)) : m.org_never }))}
          />
          <ProblemAlert error={create.error} />
          <Button type="submit" isPending={create.isPending}>
            {m.org_api_key_create}
          </Button>
        </Form>
      </Section>
    </div>
  );
}
