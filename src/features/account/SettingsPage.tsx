import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { isLocale, locales, m, setLocale, useLocale } from "#src/core/i18n/messages.ts";
import { meQuery } from "#src/core/session/queries.ts";
import { useSignOut } from "#src/core/session/sign-out.ts";
import { Options } from "#src/core/ui/Field.tsx";
import { Group, LinkRow, Setting } from "#src/core/ui/Group.tsx";
import { Page } from "#src/core/ui/Page.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { Seg } from "#src/core/ui/Seg.tsx";
import { savedTheme, saveTheme, type Theme } from "#src/core/ui/theme.ts";
import { defaultOrg } from "../orgs/active-org.ts";
import { orgPages } from "../orgs/pages.ts";
import { orgQuery, orgsQuery } from "../orgs/queries.ts";
import { useUpdateProfile } from "./queries.ts";

const languageNames = { en: "English", es: "Español" } as const;

export function SettingsPage() {
  const { data: me } = useSuspenseQuery(meQuery);
  const { data: orgs } = useSuspenseQuery(orgsQuery);
  const current = defaultOrg(orgs);
  const { data: org } = useQuery({ ...orgQuery(current?.id ?? ""), enabled: current !== undefined });
  const [theme, setTheme] = useState(savedTheme);
  const language = useLocale();
  const update = useUpdateProfile();
  const signOut = useSignOut();
  const languageId = useId();
  const themes: { value: Theme; label: string }[] = [
    { value: "light", label: m.theme_light },
    { value: "auto", label: m.theme_auto },
    { value: "dark", label: m.theme_dark },
  ];

  return (
    <Page title={m.settings_title} parent="/">
      <Group title={m.settings_account}>
        <div className="group-body">
          <LinkRow to="/settings/profile" label={m.settings_profile} value={me.email} />
        </div>
      </Group>
      {org && (
        <Group title={org.name}>
          <div className="group-body">
            {orgPages(org).map((page) => (
              <LinkRow
                key={page.path}
                to={`/o/$orgId/settings/${page.path}`}
                params={{ orgId: org.id }}
                label={m[page.label]}
              />
            ))}
          </div>
        </Group>
      )}
      <Group title={m.settings_appearance}>
        <div className="group-body">
          <Setting label={m.settings_theme} className="seg-row">
            <Seg
              label={m.settings_theme}
              options={themes}
              value={theme}
              onChange={(value) => {
                saveTheme(value);
                setTheme(value);
              }}
            />
          </Setting>
          <Setting label={m.settings_language} htmlFor={languageId}>
            <select
              id={languageId}
              value={language}
              onChange={(event) => {
                const next = event.target.value;
                if (isLocale(next)) {
                  update.mutate({ locale: next }, { onSuccess: () => setLocale(next) });
                }
              }}
            >
              <Options options={locales.map((code) => ({ value: code, label: languageNames[code] }))} />
            </select>
          </Setting>
        </div>
        <ProblemAlert error={update.error} />
      </Group>
      <Group title={m.settings_security}>
        <div className="group-body">
          <LinkRow
            to="/settings/security"
            label={m.settings_security}
            value={me.mfa_enabled ? m.security_two_factor_on : m.security_two_factor_off}
          />
        </div>
      </Group>
      <Group title={m.settings_your_data}>
        <div className="group-body">
          <LinkRow to="/settings/privacy" label={m.settings_privacy} />
        </div>
      </Group>
      <Group>
        <div className="group-body">
          <button type="button" className="setting action danger" onClick={() => signOut.mutate()}>
            {m.auth_sign_out}
          </button>
        </div>
      </Group>
    </Page>
  );
}
