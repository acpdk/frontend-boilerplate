import { useSuspenseQuery } from "@tanstack/react-query";
import { m } from "#src/core/i18n/messages.ts";
import { linkedProvidersQuery } from "#src/core/session/oidc.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { Section } from "#src/core/ui/Section.tsx";
import { providersQuery } from "../auth/queries.ts";
import { useLinkProvider, useUnlinkProvider } from "./queries.ts";

export function LinkedAccountsSection() {
  const { data: providers } = useSuspenseQuery(providersQuery);
  const { data: linked } = useSuspenseQuery(linkedProvidersQuery);
  const link = useLinkProvider();
  const unlink = useUnlinkProvider();

  if (providers.length === 0) {
    return null;
  }

  return (
    <Section title={m.security_linked_title} description={m.security_linked_description}>
      <ul className="flex flex-col divide-y divide-line">
        {providers.map((provider) => (
          <li key={provider} className="flex items-center justify-between gap-4 py-2">
            <span className="font-medium capitalize">{provider}</span>
            {linked.includes(provider) ? (
              <Button variant="secondary" onPress={() => unlink.mutate(provider)}>
                {m.security_unlink}
              </Button>
            ) : (
              <Button variant="secondary" onPress={() => link.mutate(provider)}>
                {m.security_link}
              </Button>
            )}
          </li>
        ))}
      </ul>
      <ProblemAlert error={link.error ?? unlink.error} />
    </Section>
  );
}
