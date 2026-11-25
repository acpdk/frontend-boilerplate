import { useSuspenseQuery } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { Form } from "react-aria-components";
import { isLocale, locales, m, setLocale } from "#src/core/i18n/messages.ts";
import { meQuery } from "#src/core/session/queries.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { field } from "#src/core/ui/form.ts";
import { Notice } from "#src/core/ui/Notice.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { Section } from "#src/core/ui/Section.tsx";
import { TextField } from "#src/core/ui/TextField.tsx";
import { useUpdateProfile } from "./queries.ts";

const languageNames = { en: "English", es: "Español" } as const;

export function ProfilePage() {
  const { data: me } = useSuspenseQuery(meQuery);
  const update = useUpdateProfile();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const language = field(form, "locale");
    update.mutate(
      { name: field(form, "name"), locale: language },
      { onSuccess: () => (isLocale(language) ? setLocale(language) : undefined) },
    );
  }

  return (
    <Section title={m.settings_profile}>
      <Form onSubmit={submit} className="flex max-w-sm flex-col gap-4">
        <TextField label={m.auth_name} name="name" defaultValue={me.name} autoComplete="name" isRequired />
        <TextField label={m.auth_email} value={me.email} isReadOnly />
        <label className="flex flex-col gap-1 text-sm font-medium">
          {m.settings_language}
          <select
            name="locale"
            defaultValue={me.locale}
            className="h-10 rounded-md border border-line bg-surface px-3 font-normal"
          >
            {locales.map((code) => (
              <option key={code} value={code}>
                {languageNames[code]}
              </option>
            ))}
          </select>
        </label>
        <ProblemAlert error={update.error} />
        {update.isSuccess && <Notice>{m.common_saved}</Notice>}
        <Button type="submit" isPending={update.isPending}>
          {m.common_save}
        </Button>
      </Form>
    </Section>
  );
}
