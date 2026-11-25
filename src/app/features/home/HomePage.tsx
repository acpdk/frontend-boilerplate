import { useSuspenseQuery } from "@tanstack/react-query";
import { m } from "#src/core/i18n/messages.ts";
import { meQuery } from "#src/core/session/queries.ts";

export function HomePage() {
  const { data: me } = useSuspenseQuery(meQuery);
  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">{m.product_home_greeting(me.name)}</h1>
    </main>
  );
}
