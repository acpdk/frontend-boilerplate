import { expect, mailLink, signUp, test, uniqueEmail } from "./support.ts";

test("organizations: invitations, permissions, roles, API keys, audit log and ownership", async ({ page, browser }) => {
  const owner = uniqueEmail();
  const member = uniqueEmail();
  await signUp(page, owner, "Olivia Owner");

  await page.getByRole("button", { name: /^Organization: / }).click();
  await page.getByRole("button", { name: "New organization" }).click();
  await page.getByLabel("Organization name").fill("Acme");
  await page.getByRole("button", { name: "Create organization" }).click();
  await expect(page.getByRole("heading", { name: "Members" })).toBeVisible();
  const orgPath = new URL(page.url()).pathname.replace(/\/settings\/members$/, "");

  await page.getByLabel("Email").fill(member);
  await page.getByRole("button", { name: "Send invitation" }).click();
  await expect(page.getByRole("status")).toHaveText("Invitation sent.");
  await expect(page.getByRole("list", { name: "Invitations" })).toContainText(member);

  const memberPage = await (await browser.newContext({ locale: "en-US" })).newPage();
  await signUp(memberPage, member, "Bob Member");
  await memberPage.goto(await mailLink(member, "accept-invitation"));
  await memberPage.getByRole("button", { name: "Accept invitation" }).click();
  await expect(memberPage).toHaveURL(new RegExp(`${orgPath}$`));
  await expect(memberPage.getByRole("button", { name: "Organization: Acme" })).toBeVisible();

  await memberPage.getByRole("link", { name: "Settings" }).click();
  await memberPage.getByRole("link", { name: "Members" }).click();
  await expect(memberPage.getByRole("list", { name: "Members" }).getByRole("listitem")).toHaveCount(2);
  await expect(memberPage.getByRole("button", { name: "Send invitation" })).toHaveCount(0);
  await expect(memberPage.getByRole("link", { name: "API keys" })).toHaveCount(0);
  const forced = await memberPage.evaluate(
    (path) =>
      fetch(`/api/v1/orgs/${path.split("/").at(-1)}/invitations`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "intruder@example.com", role_id: "00000000-0000-0000-0000-000000000000" }),
      }).then((response) => response.status),
    orgPath,
  );
  expect(forced).toBe(403);
  await memberPage.goto(`${orgPath}/settings/api-keys`);
  await expect(memberPage.getByRole("heading", { name: "You do not have permission to do that." })).toBeVisible();

  await page.goto(`${orgPath}/settings/roles`);
  await page.getByRole("link", { name: "New role" }).click();
  await page.getByLabel("Role name").fill("Auditor");
  await page.getByText("View audit log").click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Auditor", { exact: true })).toBeVisible();

  await page.goto("/settings");
  await page.getByRole("link", { name: "API keys" }).click();
  await page.getByLabel("Key name").fill("CI");
  await page.getByText("View members", { exact: true }).click();
  await page.getByRole("button", { name: "Create API key" }).click();
  await expect(page.getByRole("figure", { name: "New API key" })).toContainText("sk_");
  await expect(page.getByRole("list", { name: "API keys" })).toContainText("CI");

  await page.goto(`${orgPath}/settings/audit-log`);
  const log = page.getByRole("list", { name: "Audit log" });
  await expect(log).toContainText("Invitation sent");
  await expect(log).toContainText("Role created");
  await expect(log).toContainText("API key created");

  await page.goto(`${orgPath}/settings/members`);
  await page.getByRole("button", { name: /^Role of Bob Member/ }).click();
  await page.getByRole("dialog").getByRole("option", { name: "Admin" }).click();
  await expect(page.getByRole("button", { name: "Role of Bob Member: Admin" })).toBeVisible();
  await page.goto(`${orgPath}/settings/general`);
  await page.getByRole("button", { name: "Transfer ownership" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Transfer ownership" }).click();
  await expect(page.getByRole("button", { name: "Leave organization" })).toBeVisible();

  await page.getByRole("button", { name: "Leave organization" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Leave organization" }).click();
  await expect(page.getByRole("heading", { name: "Welcome, Olivia Owner" })).toBeVisible();
  await page.goto(orgPath);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});
