import { useSuspenseQuery } from "@tanstack/react-query";
import { m } from "#src/core/i18n/messages.ts";
import { meQuery } from "#src/core/session/queries.ts";
import { useOrg } from "#src/features/orgs/permissions.ts";

export function HomePage() {
  const { data: me } = useSuspenseQuery(meQuery);
  const { org } = useOrg();
  return (
    <main className="flex flex-col gap-2 p-6">
      <h1 className="text-2xl font-semibold">{m.product_home_greeting(me.name)}</h1>
      <p className="text-muted">{org.name}</p>
    </main>
  );
}
