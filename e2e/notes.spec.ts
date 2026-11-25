import { expect, mailLink, signUp, test, uniqueEmail } from "./support.ts";

test("example product module: notes with read and write permissions", async ({ page, browser, baseURL }) => {
  const member = uniqueEmail();
  await signUp(page, uniqueEmail(), "Nora Notes");
  const headers = { origin: baseURL ?? "" };
  const created = await page.request.post("/api/v1/orgs", { data: { name: "Notebook" }, headers });
  const orgId: string = (await created.json()).id;
  const roles: { id: string; builtin: string | null }[] = await (
    await page.request.get(`/api/v1/orgs/${orgId}/roles`)
  ).json();
  await page.request.post(`/api/v1/orgs/${orgId}/invitations`, {
    data: { email: member, role_id: roles.find((role) => role.builtin === "member")?.id },
    headers,
  });

  await page.goto(`/o/${orgId}`);
  await page.getByRole("link", { name: "Notes" }).click();
  await expect(page.getByText("No notes yet.")).toBeVisible();
  await page.getByLabel("New note").fill("Ship the boilerplate\nwith docs");
  await page.getByRole("button", { name: "Add note" }).click();
  const notes = page.getByRole("list", { name: "Notes" });
  await expect(notes).toContainText("Ship the boilerplate");

  const memberPage = await (await browser.newContext({ locale: "en-US" })).newPage();
  await signUp(memberPage, member, "Max Member");
  await memberPage.goto(await mailLink(member, "accept-invitation"));
  await memberPage.getByRole("button", { name: "Accept invitation" }).click();
  await memberPage.getByRole("link", { name: "Notes" }).click();
  await expect(memberPage.getByRole("list", { name: "Notes" })).toContainText("Ship the boilerplate");
  await expect(memberPage.getByLabel("New note")).toHaveCount(0);
  await expect(memberPage.getByRole("button", { name: "Remove" })).toHaveCount(0);
  const forced = await memberPage.request.post(`/api/v1/orgs/${orgId}/notes`, { data: { body: "x" }, headers });
  expect(forced.status()).toBe(403);

  await notes.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("No notes yet.")).toBeVisible();
  await page.goto(`/o/${orgId}/settings/audit-log`);
  await expect(page.getByRole("list", { name: "Audit log" })).toContainText("Note created");
  await expect(page.getByRole("list", { name: "Audit log" })).toContainText("Note deleted");
  await page.getByRole("link", { name: "Roles" }).click();
  await page.getByRole("button", { name: "New role" }).click();
  await expect(page.getByRole("dialog")).toContainText("Write notes");
});
