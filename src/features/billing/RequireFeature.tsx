import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { isProblem } from "#src/core/api/problem.ts";
import { m } from "#src/core/i18n/messages.ts";
import { Icon } from "#src/core/ui/Icon.tsx";
import { BILLING_READ, useOrg } from "../orgs/permissions.ts";
import { billingQuery } from "./queries.ts";

export function useEntitlement(feature: string): boolean | undefined {
  const { org } = useOrg();
  const { data, isError } = useQuery(billingQuery(org.id));
  return isError ? false : data?.entitlements.features.includes(feature);
}

export function RequireFeature({ feature, children }: { feature: string; children: ReactNode }) {
  const { org, can } = useOrg();
  const { error } = useQuery(billingQuery(org.id));
  const entitled = useEntitlement(feature);
  if (entitled === undefined || isProblem(error, "forbidden")) {
    return null;
  }
  if (entitled) {
    return children;
  }
  return (
    <div className="banner">
      <Icon name="lock" />
      <div className="stack">
        <span>{m.billing_upgrade_needed}</span>
        {can(BILLING_READ) && (
          <Link to="/o/$orgId/settings/billing" params={{ orgId: org.id }}>
            {m.billing_see_plans}
          </Link>
        )}
      </div>
    </div>
  );
}
