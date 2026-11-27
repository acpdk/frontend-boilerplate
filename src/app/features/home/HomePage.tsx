import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { m } from "#src/core/i18n/messages.ts";
import { meQuery } from "#src/core/session/queries.ts";
import { Notice } from "#src/core/ui/Banner.tsx";
import { Group } from "#src/core/ui/Group.tsx";
import { RequireFeature } from "#src/features/billing/RequireFeature.tsx";
import { useOrg } from "#src/features/orgs/permissions.ts";

export function HomePage() {
  const { data: me } = useSuspenseQuery(meQuery);
  const { org } = useOrg();

  useEffect(() => {
    document.title = org.name;
  }, [org.name]);

  return (
    <div className="stack">
      <div className="view-head">
        <h1>{m.product_home_greeting(me.name)}</h1>
        <span className="meta">{org.name}</span>
      </div>
      <Group title={m.product_feature_priority_support}>
        <RequireFeature feature="priority_support">
          <Notice tone="ok">{m.product_priority_support_ready}</Notice>
        </RequireFeature>
      </Group>
    </div>
  );
}
