import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const problem = (code: string, status: number) =>
  Response.json({ type: `/problems/${code}`, title: code, status }, { status });

const fetch = vi.fn<typeof globalThis.fetch>();

async function client() {
  const { api } = await import("./client.ts");
  return api;
}

async function whenRecoveryPending() {
  const { pendingRecovery } = await import("../session/recovery.ts");
  await vi.waitFor(() => expect(pendingRecovery()).toBeDefined());
  return pendingRecovery();
}

beforeEach(() => {
  vi.resetModules();
  fetch.mockReset();
  vi.stubGlobal("fetch", fetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("api client recovery", () => {
  it("retries once after the user confirms their identity", async () => {
    fetch.mockResolvedValueOnce(problem("step-up-required", 403)).mockResolvedValueOnce(Response.json({ ok: 1 }));
    const result = (await client()).POST("/api/v1/auth/totp");
    (await whenRecoveryPending())?.finish({ headers: {} });
    expect((await result).response.status).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("repeats the same body with the challenge token", async () => {
    fetch
      .mockResolvedValueOnce(problem("challenge-required", 403))
      .mockResolvedValueOnce(new Response(null, { status: 202 }));
    const result = (await client()).POST("/api/v1/auth/password/forgot", { body: { email: "a@example.com" } });
    (await whenRecoveryPending())?.finish({ headers: { "x-turnstile-token": "t" } });
    await result;
    const retried = fetch.mock.calls[1]?.[0];
    expect(retried).toBeInstanceOf(Request);
    expect((retried as Request).headers.get("x-turnstile-token")).toBe("t");
    expect(await (retried as Request).json()).toEqual({ email: "a@example.com" });
  });

  it("surfaces the original problem when the user cancels", async () => {
    fetch.mockResolvedValueOnce(problem("step-up-required", 403));
    const result = (await client()).DELETE("/api/v1/auth/totp");
    (await whenRecoveryPending())?.finish(undefined);
    await expect(result).rejects.toMatchObject({ code: "step-up-required" });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("does not offer recovery for other problems", async () => {
    fetch.mockResolvedValueOnce(problem("forbidden", 403));
    await expect((await client()).GET("/api/v1/me")).rejects.toMatchObject({ code: "forbidden" });
    const { pendingRecovery } = await import("../session/recovery.ts");
    expect(pendingRecovery()).toBeUndefined();
  });
  it("shares one step-up between concurrent requests", async () => {
    fetch
      .mockResolvedValueOnce(problem("step-up-required", 403))
      .mockResolvedValueOnce(problem("step-up-required", 403))
      .mockImplementation(() => Promise.resolve(Response.json({ ok: 1 })));
    const api = await client();
    const first = api.POST("/api/v1/auth/totp");
    const second = api.DELETE("/api/v1/auth/totp");
    const recovery = await whenRecoveryPending();
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    recovery?.finish({ headers: {} });
    expect((await first).response.status).toBe(200);
    expect((await second).response.status).toBe(200);
  });

  it("ignores a late finish from a recovery that was already closed", async () => {
    fetch
      .mockResolvedValueOnce(problem("step-up-required", 403))
      .mockResolvedValueOnce(problem("step-up-required", 403));
    const api = await client();
    const first = api.POST("/api/v1/auth/totp");
    const stale = await whenRecoveryPending();
    stale?.finish(undefined);
    await expect(first).rejects.toMatchObject({ code: "step-up-required" });
    const second = api.POST("/api/v1/auth/totp");
    const { pendingRecovery } = await import("../session/recovery.ts");
    await vi.waitFor(() => expect(pendingRecovery()).not.toBe(stale));
    stale?.finish({ headers: {} });
    expect(pendingRecovery()).toBeDefined();
    pendingRecovery()?.finish(undefined);
    await expect(second).rejects.toMatchObject({ code: "step-up-required" });
  });
});
