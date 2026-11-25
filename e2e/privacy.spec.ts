import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, signUp, test, uniqueEmail } from "./support.ts";

async function downloadedJson(page: Page, list: ReturnType<Page["getByRole"]>) {
  const download = page.waitForEvent("download");
  await list.getByRole("button", { name: "Download" }).first().click();
  return JSON.parse(readFileSync(await (await download).path(), "utf8"));
}

test("consents follow Global Privacy Control", async ({ page }) => {
  await signUp(page, uniqueEmail(), "Pia Privacy");
  await page.goto("/settings/privacy");
  const ads = page.getByLabel("Personalized advertising");
  const analytics = page.getByLabel("Usage analytics to improve the product");
  await analytics.check();
  await ads.check();
  await expect(ads).toBeChecked();
  await page.reload();
  await expect(analytics).toBeChecked();
  await expect(ads).toBeChecked();

  await page.context().setExtraHTTPHeaders({ "sec-gpc": "1" });
  await page.addInitScript(() => Object.defineProperty(navigator, "globalPrivacyControl", { value: true }));
  await page.reload();
  await expect(page.getByText("Your browser sends Global Privacy Control")).toBeVisible();
  await expect(ads).not.toBeChecked();
  await expect(page.getByText("Turned off by Global Privacy Control")).toBeVisible();
  await expect(analytics).toBeChecked();
});

test("personal and organization exports, and account deletion with a grace period", async ({ page }) => {
  await signUp(page, uniqueEmail(), "Pia Privacy");
  await page.goto("/settings/privacy");
  await page.getByRole("button", { name: "Request export" }).click();
  const exports = page.getByRole("list", { name: "Data exports" });
  await expect(exports).toContainText("Ready until", { timeout: 20_000 });
  const personal = await downloadedJson(page, exports);
  expect(personal.format).toContain("backend-export-v1");
  expect(JSON.stringify(personal.data)).toContain("Pia Privacy");

  await page.getByRole("link", { name: "Organization settings" }).click();
  await page.getByRole("link", { name: "Data", exact: true }).click();
  await page.getByRole("button", { name: "Request export" }).click();
  const orgExports = page.getByRole("list", { name: "Data exports" });
  await expect(orgExports).toContainText("Ready until", { timeout: 20_000 });
  const organization = await downloadedJson(page, orgExports);
  expect(organization.format).toContain("backend-export-v1");

  await page.goto("/settings/privacy");
  await page.getByRole("button", { name: "Delete my account" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete my account" }).click();
  await expect(page.getByRole("status")).toContainText("Your account will be deleted on");
  await page.getByRole("button", { name: "Keep my account" }).click();
  await expect(page.getByRole("button", { name: "Delete my account" })).toBeVisible();
});
