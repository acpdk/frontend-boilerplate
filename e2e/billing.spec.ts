import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, signUp, test, uniqueEmail } from "./support.ts";

const backend = process.env.E2E_BACKEND_URL ?? "http://localhost:8080";
const webhookSecret = process.env.E2E_PADDLE_WEBHOOK_SECRET ?? "pdl_ntfset_e2e";
const stub = readFileSync(new URL("paddle-stub.js", import.meta.url), "utf8");

test("checkout unlocks a gated feature without reloading", async ({ page, request }) => {
  await page.route("https://cdn.paddle.com/paddle/v2/paddle.js", (route) =>
    route.fulfill({ contentType: "text/javascript", body: stub }),
  );
  await signUp(page, uniqueEmail(), "Paula Payer");
  const feature = page.getByRole("region", { name: "Priority support" });
  await expect(feature).toContainText("Your current plan does not include this feature.");

  await feature.getByRole("link", { name: "See plans" }).click();
  await expect(page.getByRole("article", { name: "Free" })).toContainText("Current plan");
  const pro = page.getByRole("article", { name: "Pro" });
  await expect(pro).toContainText("Up to 25 members");
  await pro.getByRole("button", { name: "€12.00 per month" }).click();

  const checkout = await page.evaluate(() => {
    const stubbed = Reflect.get(window, "paddleStub");
    return stubbed.checkouts.at(-1);
  });
  expect(checkout.items).toEqual([{ priceId: "pri_e2e_monthly", quantity: 1 }]);
  expect(checkout.customData.checkout_token).toBeTruthy();

  await page.evaluate(() => Reflect.get(window, "paddleStub").options.eventCallback({ name: "checkout.completed" }));
  await expect(page.getByRole("status")).toHaveText("Payment received. Activating your plan…");

  const now = new Date().toISOString();
  const event = JSON.stringify({
    event_id: `evt_${Date.now()}`,
    event_type: "subscription.created",
    occurred_at: now,
    notification_id: "ntf_e2e",
    data: {
      id: `sub_${Date.now()}`,
      status: "active",
      customer_id: "ctm_e2e",
      custom_data: checkout.customData,
      items: [{ status: "active", quantity: 1, price: { id: "pri_e2e_monthly", product_id: "pro_e2e" } }],
      current_billing_period: { starts_at: now, ends_at: new Date(Date.now() + 30 * 86_400_000).toISOString() },
      scheduled_change: null,
      updated_at: now,
    },
  });
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHmac("sha256", webhookSecret).update(`${timestamp}:${event}`).digest("hex");
  const delivered = await request.post(`${backend}/api/v1/webhooks/paddle`, {
    data: event,
    headers: { "content-type": "application/json", "paddle-signature": `ts=${timestamp};h1=${signature}` },
  });
  expect(delivered.status()).toBe(200);

  await expect(pro).toContainText("Current plan", { timeout: 15_000 });
  await expect(page.getByRole("list", { name: "Subscriptions" })).toContainText("Active");
  await expect(page.getByRole("button", { name: "Manage subscription" })).toBeVisible();

  await page.getByRole("link", { name: "Home" }).click();
  await expect(page.getByRole("region", { name: "Priority support" })).toContainText("Priority support is active.");
});
