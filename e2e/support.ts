import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { test as base, expect, type Page } from "@playwright/test";

export { expect };

export const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    await page.addInitScript(() => {
      document.addEventListener("securitypolicyviolation", (event) => {
        document.documentElement.dataset.cspViolation = `${event.effectiveDirective} ${event.blockedURI}`;
      });
    });
    await use(page);
    expect(await page.evaluate(() => document.documentElement.dataset.cspViolation)).toBeUndefined();
  },
});

export const uniqueEmail = () => `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;

export const PASSWORD = "a long and unique test passphrase";

export async function mailLink(to: string, path: string): Promise<string> {
  const log = process.env.E2E_MAIL_LOG;
  if (!log) {
    throw new Error("Set E2E_MAIL_LOG to the backend log file");
  }
  const pattern = new RegExp(`https?://\\S+/${path}#token=[\\w.-]+`);
  await expect
    .poll(() => linksTo(log, to, pattern).length, { message: `email with /${path} for ${to}`, timeout: 15_000 })
    .toBeGreaterThan(0);
  return linksTo(log, to, pattern).at(-1) ?? "";
}

function linksTo(log: string, to: string, pattern: RegExp): string[] {
  return readFileSync(log, "utf8")
    .split("\n")
    .filter((line) => line.includes('"mail"'))
    .map((line) => JSON.parse(line).fields)
    .filter((fields) => fields.to === to)
    .flatMap((fields) => String(fields.text).match(pattern) ?? []);
}

export function totp(secret: string, at = Date.now()): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = [...secret.replace(/=+$/, "")]
    .map((char) => alphabet.indexOf(char).toString(2).padStart(5, "0"))
    .join("");
  const key = Buffer.from(bits.match(/.{8}/g)?.map((byte) => Number.parseInt(byte, 2)) ?? []);
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(at / 30_000)));
  const digest = createHmac("sha1", key).update(counter).digest();
  const offset = (digest.at(-1) ?? 0) & 0xf;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

export async function addVirtualAuthenticator(page: Page): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
}

const backend = process.env.E2E_BACKEND_URL ?? "http://localhost:8080";

const randomIp = () => `198.51.100.${Math.floor(Math.random() * 254) + 1}`;

export async function signUp(page: Page, email: string, name = "E2E User"): Promise<void> {
  await createAccount(page, email, name);
  await confirmEmail(page, email, name);
}

export async function createAccount(page: Page, email: string, name = "E2E User"): Promise<void> {
  const origin = new URL(
    page.url() === "about:blank" ? (process.env.E2E_BASE_URL ?? "http://localhost:5173") : page.url(),
  ).origin;
  const response = await page.request.post(`${backend}/api/v1/auth/signup`, {
    data: { email, name, password: PASSWORD, locale: "en" },
    headers: { origin, "cf-connecting-ip": randomIp() },
  });
  expect(response.status()).toBe(202);
}

export async function signUpWithForm(page: Page, email: string, name = "E2E User"): Promise<void> {
  await page.goto("/sign-up");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("status")).toContainText("Check your inbox");
  await confirmEmail(page, email, name);
}

async function confirmEmail(page: Page, email: string, name: string): Promise<void> {
  await page.goto(await mailLink(email, "verify-email"));
  await page.getByRole("button", { name: "Confirm email" }).click();
  await expect(page.getByRole("heading", { name: `Welcome, ${name}` })).toBeVisible();
}

export async function signOut(page: Page): Promise<void> {
  await page.goto("/settings");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in/);
}
