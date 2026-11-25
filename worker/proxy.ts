export interface Env {
  ORIGIN_URL: string;
  CF_ACCESS_CLIENT_ID: string;
  CF_ACCESS_CLIENT_SECRET: string;
}

export const MAX_BODY_BYTES = 1_048_576;

const requestHeaders = [
  "accept",
  "accept-language",
  "content-length",
  "content-type",
  "cookie",
  "idempotency-key",
  "if-none-match",
  "origin",
  "sec-fetch-dest",
  "sec-fetch-mode",
  "sec-fetch-site",
  "sec-gpc",
  "user-agent",
  "x-turnstile-token",
];

const responseHeaders = [
  "cache-control",
  "content-type",
  "etag",
  "ratelimit",
  "ratelimit-policy",
  "retry-after",
  "x-request-id",
];

export async function proxy(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/v1/") || url.pathname.startsWith("/api/v1/webhooks/")) {
    return problem(404, "not-found", "Not found");
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return problem(413, "payload-too-large", "Payload too large");
  }
  const headers = pick(request.headers, requestHeaders);
  headers.set("cf-access-client-id", env.CF_ACCESS_CLIENT_ID);
  headers.set("cf-access-client-secret", env.CF_ACCESS_CLIENT_SECRET);
  try {
    const response = await fetch(new URL(url.pathname + url.search, env.ORIGIN_URL), {
      method: request.method,
      headers,
      body: request.body,
      redirect: "manual",
    });
    const returned = pick(response.headers, responseHeaders);
    for (const cookie of response.headers.getSetCookie()) {
      returned.append("set-cookie", cookie);
    }
    return new Response(response.body, { status: response.status, headers: returned });
  } catch {
    return problem(502, "unavailable", "Service unavailable");
  }
}

function pick(source: Headers, names: readonly string[]): Headers {
  const headers = new Headers();
  for (const name of names) {
    const value = source.get(name);
    if (value !== null) {
      headers.set(name, value);
    }
  }
  return headers;
}

function problem(status: number, code: string, title: string): Response {
  return Response.json(
    { type: `/problems/${code}`, title, status },
    { status, headers: { "content-type": "application/problem+json", "cache-control": "no-store" } },
  );
}
