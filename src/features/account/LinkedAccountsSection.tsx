import { useSuspenseQuery } from "@tanstack/react-query";
import { m } from "#src/core/i18n/messages.ts";
import { linkedProvidersQuery, providerName } from "#src/core/session/oidc.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { Group, Row } from "#src/core/ui/Group.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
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
    <Group title={m.security_linked_title} description={m.security_linked_description}>
      <ul className="list" aria-label={m.security_linked_title}>
        {providers.map((provider) => (
          <Row key={provider} title={providerName(provider)}>
            {linked.includes(provider) ? (
              <Button variant="danger" size="sm" onClick={() => unlink.mutate(provider)}>
                {m.security_unlink}
              </Button>
            ) : (
              <Button size="sm" onClick={() => link.mutate(provider)}>
                {m.security_link}
              </Button>
            )}
          </Row>
        ))}
      </ul>
      <ProblemAlert error={link.error ?? unlink.error} />
    </Group>
  );
}
