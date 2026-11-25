import { createFileRoute } from "@tanstack/react-router";
import { BillingPage } from "#src/features/billing/BillingPage.tsx";
import { billingQuery, plansQuery } from "#src/features/billing/queries.ts";
import { BILLING_READ, requirePermission } from "#src/features/orgs/permissions.ts";

export const Route = createFileRoute("/_authenticated/o/$orgId/(core)/settings/billing")({
  beforeLoad: ({ context, params }) => requirePermission(context.queryClient, params.orgId, BILLING_READ),
  loader: ({ context: { queryClient }, params: { orgId } }) =>
    Promise.all([queryClient.ensureQueryData(billingQuery(orgId)), queryClient.ensureQueryData(plansQuery)]),
  component: BillingPage,
});
