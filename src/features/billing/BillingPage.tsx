import { CheckoutEventNames } from "@paddle/paddle-js";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { type ReactNode, useEffect, useState } from "react";
import { product } from "#src/app/product.ts";
import type { Plan } from "#src/core/api/pending.ts";
import { formatDateTime } from "#src/core/i18n/format.ts";
import { locale, type MessageKey, m } from "#src/core/i18n/messages.ts";
import { meQuery } from "#src/core/session/queries.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { Notice } from "#src/core/ui/Notice.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { Section } from "#src/core/ui/Section.tsx";
import { BILLING_MANAGE, useOrg } from "../orgs/permissions.ts";
import { billingConfigured, loadPaddle, onPaddleEvent } from "./paddle.ts";
import { billingQuery, plansQuery, pricesQuery, usePortal } from "./queries.ts";

const CONFIRMATION_TIMEOUT_MS = 30_000;

const statuses: Partial<Record<string, MessageKey>> = {
  active: "billing_status_active",
  trialing: "billing_status_trialing",
  past_due: "billing_status_past_due",
  paused: "billing_status_paused",
  canceled: "billing_status_canceled",
};

export function BillingPage() {
  const { org, can } = useOrg();
  const { data: me } = useSuspenseQuery(meQuery);
  const { data: catalog } = useSuspenseQuery(plansQuery);
  const [confirming, setConfirming] = useState<{ since: number; plans: string }>();
  const { data: billing } = useSuspenseQuery({ ...billingQuery(org.id), refetchInterval: confirming ? 2000 : false });
  const priceIds = Object.values(catalog.plans).flatMap((plan) => plan.prices);
  const { data: prices } = useQuery({ ...pricesQuery(priceIds), enabled: billingConfigured() });
  const portal = usePortal(org.id);
  const manage = can(BILLING_MANAGE) && billingConfigured();
  const active = billing.entitlements.plans.join();

  useEffect(
    () =>
      onPaddleEvent((event) => {
        if (event.name === CheckoutEventNames.CHECKOUT_COMPLETED) {
          setConfirming({ since: Date.now(), plans: active });
        }
      }),
    [active],
  );

  useEffect(() => {
    if (confirming && (active !== confirming.plans || Date.now() - confirming.since > CONFIRMATION_TIMEOUT_MS)) {
      setConfirming(undefined);
    }
  });

  async function subscribe(priceId: string) {
    const paddle = await loadPaddle();
    const { customData, customerId } = billing.checkout;
    paddle?.Checkout.open({
      items: [{ priceId, quantity: 1 }],
      customData,
      customer: customerId ? { id: customerId } : { email: me.email },
      settings: { displayMode: "overlay", locale },
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {confirming && <Notice>{m.billing_confirming}</Notice>}
      {!billingConfigured() && <Notice>{m.billing_not_configured}</Notice>}
      <Section title={m.billing_plans_title}>
        <div className="grid gap-4 sm:grid-cols-2">
          <PlanCard plan={catalog.free} current={billing.entitlements.plans.includes("free")} />
          {Object.entries(catalog.plans).map(([key, plan]) => (
            <PlanCard key={key} plan={plan} current={billing.entitlements.plans.includes(key)}>
              {manage &&
                !billing.entitlements.plans.includes(key) &&
                plan.prices.map((priceId) => (
                  <Button key={priceId} onPress={() => subscribe(priceId)}>
                    {prices?.get(priceId) ?? m.billing_choose(plan.name)}
                  </Button>
                ))}
            </PlanCard>
          ))}
        </div>
      </Section>
      {billing.subscriptions.length > 0 && (
        <Section title={m.billing_subscriptions_title}>
          <ul aria-label={m.billing_subscriptions_title} className="flex flex-col divide-y divide-line text-sm">
            {billing.subscriptions.map((subscription) => (
              <li key={subscription.id} className="flex flex-col gap-1 py-2">
                <span className="font-medium">{statusLabel(subscription.status)}</span>
                {subscription.current_period_end && (
                  <span className="text-muted">
                    {m.billing_period_end(formatDateTime(subscription.current_period_end))}
                  </span>
                )}
                {subscription.scheduled_change && subscription.scheduled_change_at && (
                  <span className="text-muted">
                    {m.billing_scheduled(
                      subscription.scheduled_change,
                      formatDateTime(subscription.scheduled_change_at),
                    )}
                  </span>
                )}
              </li>
            ))}
          </ul>
          {manage && billing.checkout.customerId && (
            <div>
              <Button variant="secondary" isPending={portal.isPending} onPress={() => portal.mutate()}>
                {m.billing_manage}
              </Button>
            </div>
          )}
          <ProblemAlert error={portal.error} />
        </Section>
      )}
    </div>
  );
}

function statusLabel(status: string): string {
  const key = statuses[status];
  return key ? m[key] : status;
}

function PlanCard({ plan, current, children }: { plan: Plan; current: boolean; children?: ReactNode }) {
  return (
    <article aria-label={plan.name} className="flex flex-col gap-3 rounded-lg border border-line p-4">
      <h3 className="flex items-center gap-2 font-semibold">
        {plan.name}
        {current && <span className="rounded bg-accent/15 px-2 text-xs text-accent">{m.billing_current}</span>}
      </h3>
      <ul className="flex flex-col gap-1 text-sm text-muted">
        {plan.features.map((feature) => {
          const label = product.features?.[feature];
          return <li key={feature}>{label ? m[label] : feature}</li>;
        })}
        {Object.entries(plan.limits).map(([name, value]) => (
          <li key={name}>{name === "members" ? m.billing_limit_members(value) : `${name}: ${value}`}</li>
        ))}
      </ul>
      {children}
    </article>
  );
}
