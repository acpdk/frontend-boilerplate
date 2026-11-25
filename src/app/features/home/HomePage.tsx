import { useSuspenseQuery } from "@tanstack/react-query";
import { m } from "#src/core/i18n/messages.ts";
import { meQuery } from "#src/core/session/queries.ts";
import { RequireFeature } from "#src/features/billing/RequireFeature.tsx";
import { useOrg } from "#src/features/orgs/permissions.ts";

export function HomePage() {
  const { data: me } = useSuspenseQuery(meQuery);
  const { org } = useOrg();
  return (
    <main className="flex max-w-2xl flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold">{m.product_home_greeting(me.name)}</h1>
      <p className="text-muted">{org.name}</p>
      <section aria-label={m.product_feature_priority_support} className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">{m.product_feature_priority_support}</h2>
        <RequireFeature feature="priority_support">
          <p className="text-sm">{m.product_priority_support_ready}</p>
        </RequireFeature>
      </section>
    </main>
  );
}
