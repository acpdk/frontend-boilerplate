import { addVirtualAuthenticator, expect, mailLink, PASSWORD, signUp, test, totp, uniqueEmail } from "./support.ts";

test("redirects to sign-in and rejects a wrong password", async ({ page }) => {
  await page.goto("/settings/security");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fsettings%2Fsecurity/);
  await page.getByLabel("Email").fill(uniqueEmail());
  await page.getByLabel("Password").fill("not the password at all");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("The email or password is incorrect.");
});

test("account lifecycle: sign-up, passkey, two-step verification, sign-in methods, devices", async ({
  page,
  playwright,
}) => {
  const email = uniqueEmail();
  await addVirtualAuthenticator(page);
  await signUp(page, email);

  await page.goto("/settings/security");
  await page.getByLabel("Passkey name").fill("Laptop");
  await page.getByRole("button", { name: "Add a passkey" }).click();
  await expect(page.getByText("Laptop", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Turn on" }).click();
  const dialog = page.getByRole("dialog");
  const secret = (await dialog.locator("code").textContent()) ?? "";
  await dialog.getByLabel("Authentication code").fill(totp(secret));
  await dialog.getByRole("button", { name: "Confirm" }).click();
  const recoveryCodes = dialog.getByRole("list", { name: "Recovery codes" }).getByRole("listitem");
  await expect(recoveryCodes).toHaveCount(10);
  const codes = await recoveryCodes.allTextContents();
  await dialog.getByRole("button", { name: "Done" }).click();
  await expect(page.getByText("On.", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).first().click();
  await expect(page).toHaveURL(/\/sign-in/);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/mfa/);
  await page.getByRole("button", { name: "Use a recovery code" }).click();
  await page.getByLabel("Recovery code").fill(codes[0] ?? "");
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page.getByRole("heading", { name: "Welcome, E2E User" })).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("button", { name: "Sign in with a passkey" }).click();
  await expect(page.getByRole("heading", { name: "Welcome, E2E User" })).toBeVisible();

  const other = await playwright.request.newContext({ baseURL: page.url() });
  await other.post("/api/v1/auth/login", {
    data: { email, password: PASSWORD },
    headers: { origin: new URL(page.url()).origin },
  });
  await page.goto("/settings/security");
  const devices = page.getByRole("list", { name: "Devices" }).getByRole("listitem");
  await expect(devices).toHaveCount(2);
  await devices.getByRole("button", { name: "Sign out" }).click();
  await expect(devices).toHaveCount(1);
  expect((await other.get("/api/v1/me")).status()).toBe(401);
  await other.dispose();

  await page.goto("/settings/security");
  await expect(page.getByText("Two-step verification turned on")).toBeVisible();
});

test("magic link and password reset", async ({ page }) => {
  const email = uniqueEmail();
  await signUp(page, email);
  await page.getByRole("button", { name: "Sign out" }).click();

  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send link" }).click();
  await expect(page.getByRole("status")).toContainText("Check your inbox");
  await page.goto(await mailLink(email, "magic-link"));
  await expect(page).toHaveURL(/\/magic-link$/);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Welcome, E2E User" })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();

  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send link" }).click();
  await expect(page.getByRole("status")).toContainText("we sent a link");
  await page.goto(await mailLink(email, "reset-password"));
  await page.getByLabel("New password").fill(`${PASSWORD} renewed`);
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByRole("status")).toContainText("Password changed");
  await page.getByRole("link", { name: "Back to sign in" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(`${PASSWORD} renewed`);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Welcome, E2E User" })).toBeVisible();
});

test("asks for a Turnstile challenge when the network is flagged and retries the request", async ({
  page,
  request,
  baseURL,
}) => {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const response = await request.post("/api/v1/auth/password/forgot", {
      data: { email: uniqueEmail() },
      headers: { origin: baseURL ?? "" },
    });
    if (response.status() === 403) {
      break;
    }
  }
  const email = uniqueEmail();
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send link" }).click();
  await expect(page.getByRole("dialog", { name: "Quick check" })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("we sent a link", { timeout: 15_000 });
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
