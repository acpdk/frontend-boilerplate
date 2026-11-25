import { queryOptions, useMutation } from "@tanstack/react-query";
import { api, body } from "#src/core/api/client.ts";
import { catalog, checkout, redirectUrl } from "#src/core/api/pending.ts";
import { locale, m } from "#src/core/i18n/messages.ts";
import { loadPaddle } from "./paddle.ts";

interface BillingCycle {
  interval: "day" | "week" | "month" | "year";
  frequency: number;
}

const path = (orgId: string) => ({ params: { path: { org_id: orgId } } });

export const plansQuery = queryOptions({
  queryKey: ["billing", "plans"],
  queryFn: () => api.GET("/api/v1/billing/plans").then(({ data }) => catalog(data)),
  staleTime: Number.POSITIVE_INFINITY,
});

export const billingQuery = (orgId: string) =>
  queryOptions({
    queryKey: ["orgs", orgId, "billing"],
    queryFn: async () => {
      const overview = body(await api.GET("/api/v1/orgs/{org_id}/billing", path(orgId)));
      return { ...overview, checkout: checkout(overview.checkout) };
    },
  });

export const pricesQuery = (priceIds: readonly string[]) =>
  queryOptions({
    queryKey: ["billing", "prices", ...priceIds],
    queryFn: async () => {
      const paddle = await loadPaddle();
      if (!paddle || priceIds.length === 0) {
        return new Map<string, string>();
      }
      const preview = await paddle.PricePreview({ items: priceIds.map((priceId) => ({ priceId, quantity: 1 })) });
      return new Map(
        preview.data.details.lineItems.map((item) => [
          item.price.id,
          formatPrice(item.formattedTotals.total, item.price.billingCycle),
        ]),
      );
    },
    staleTime: 10 * 60_000,
  });

export const usePortal = (orgId: string) =>
  useMutation({
    mutationFn: async () => {
      const { data } = await api.POST("/api/v1/orgs/{org_id}/billing/portal", path(orgId));
      globalThis.location.assign(redirectUrl(data));
    },
  });

function formatPrice(total: string, cycle: BillingCycle | null): string {
  if (!cycle) {
    return total;
  }
  if (cycle.frequency === 1) {
    return m[`billing_per_${cycle.interval}`](total);
  }
  const every = new Intl.NumberFormat(locale, { style: "unit", unit: cycle.interval, unitDisplay: "long" });
  return m.billing_every(total, every.format(cycle.frequency));
}
