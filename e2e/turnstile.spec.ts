import { expect, test, uniqueEmail } from "./support.ts";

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
