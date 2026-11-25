import { afterEach, describe, expect, it, vi } from "vitest";
import { type Env, MAX_BODY_BYTES, proxy } from "./proxy.ts";

const env: Env = {
  ORIGIN_URL: "https://origin.example.com",
  CF_ACCESS_CLIENT_ID: "client-id",
  CF_ACCESS_CLIENT_SECRET: "client-secret",
};

function upstream(response: Response = new Response(null, { status: 204 })) {
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

function forwarded(fetch: ReturnType<typeof upstream>): { url: URL; init: RequestInit; headers: Headers } {
  const [url, init] = fetch.mock.calls[0] ?? [];
  return { url: new URL(String(url)), init: init ?? {}, headers: new Headers(init?.headers) };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("proxy", () => {
  it("forwards the path and query to the configured origin only", async () => {
    const fetch = upstream();
    await proxy(new Request("https://app.example.com/api/v1/orgs?cursor=abc"), env);
    expect(forwarded(fetch).url.href).toBe("https://origin.example.com/api/v1/orgs?cursor=abc");
  });

  it("keeps allowed request headers and drops everything else", async () => {
    const fetch = upstream();
    await proxy(
      new Request("https://app.example.com/api/v1/auth/login", {
        method: "POST",
        body: "{}",
        headers: {
          cookie: "__Host-session=s",
          origin: "https://app.example.com",
          "sec-fetch-site": "same-origin",
          "sec-gpc": "1",
          "sec-fetch-mode": "cors",
          "cf-access-client-secret": "forged",
          "x-forwarded-for": "203.0.113.9",
        },
      }),
      env,
    );
    const { headers, init } = forwarded(fetch);
    expect(init.method).toBe("POST");
    expect(headers.get("cookie")).toBe("__Host-session=s");
    expect(headers.get("origin")).toBe("https://app.example.com");
    expect(headers.get("sec-fetch-site")).toBe("same-origin");
    expect(headers.get("sec-gpc")).toBe("1");
    expect(headers.get("sec-fetch-mode")).toBeNull();
    expect(headers.get("x-forwarded-for")).toBeNull();
    expect(headers.get("cf-access-client-id")).toBe("client-id");
    expect(headers.get("cf-access-client-secret")).toBe("client-secret");
  });

  it("forwards API keys and webhook signatures the backend verifies", async () => {
    const fetch = upstream();
    await proxy(
      new Request("https://app.example.com/api/v1/webhooks/paddle", {
        method: "POST",
        body: "{}",
        headers: { "paddle-signature": "ts=1;h1=abc", "svix-id": "msg_1", authorization: "Bearer sk_org_secret" },
      }),
      env,
    );
    const { url, headers } = forwarded(fetch);
    expect(url.pathname).toBe("/api/v1/webhooks/paddle");
    expect(headers.get("paddle-signature")).toBe("ts=1;h1=abc");
    expect(headers.get("svix-id")).toBe("msg_1");
    expect(headers.get("authorization")).toBe("Bearer sk_org_secret");
  });

  it("returns the backend response unchanged, cookies and security headers included", async () => {
    const headers = new Headers({ "content-type": "application/json", "x-content-type-options": "nosniff" });
    headers.append("set-cookie", "__Host-session=a; Path=/; Secure; HttpOnly");
    headers.append("set-cookie", "__Host-signup=; Max-Age=0");
    upstream(new Response("{}", { status: 200, headers }));
    const response = await proxy(new Request("https://app.example.com/api/v1/me"), env);
    expect(response.status).toBe(200);
    expect(response.headers.getSetCookie()).toHaveLength(2);
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it.each(["/api/v2/me", "/api/v1", "/livez"])("refuses %s", async (path) => {
    const fetch = upstream();
    const response = await proxy(new Request(`https://app.example.com${path}`, { method: "POST" }), env);
    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toBe("application/problem+json");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("refuses bodies above the backend limit", async () => {
    const fetch = upstream();
    const response = await proxy(
      new Request("https://app.example.com/api/v1/orgs", {
        method: "POST",
        body: "x",
        headers: { "content-length": String(MAX_BODY_BYTES + 1) },
      }),
      env,
    );
    expect(response.status).toBe(413);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("answers a problem when the origin is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn<typeof globalThis.fetch>().mockRejectedValue(new TypeError("network")));
    const response = await proxy(new Request("https://app.example.com/api/v1/me"), env);
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ type: "/problems/unavailable", title: "Service unavailable", status: 502 });
  });
});
