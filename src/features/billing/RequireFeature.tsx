import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { isProblem } from "#src/core/api/problem.ts";
import { m } from "#src/core/i18n/messages.ts";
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
    <div className="flex flex-col gap-2 rounded-lg border border-dashed border-line p-4 text-sm">
      <p>{m.billing_upgrade_needed}</p>
      {can(BILLING_READ) && (
        <Link to="/o/$orgId/settings/billing" params={{ orgId: org.id }} className="underline">
          {m.billing_see_plans}
        </Link>
      )}
    </div>
  );
}
