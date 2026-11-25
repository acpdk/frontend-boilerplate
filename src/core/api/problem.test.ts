import { describe, expect, it } from "vitest";
import { Problem } from "./problem.ts";

describe("Problem.from", () => {
  it("reads RFC 9457 bodies and support headers", async () => {
    const response = Response.json(
      { type: "/problems/rate-limited", title: "Too many requests", status: 429, detail: "Slow down" },
      { status: 429, headers: { "retry-after": "30", "x-request-id": "r1" } },
    );
    const problem = await Problem.from(response);
    expect(problem.code).toBe("rate-limited");
    expect(problem.detail).toBe("Slow down");
    expect(problem.retryAfterSeconds).toBe(30);
    expect(problem.requestId).toBe("r1");
  });

  it("falls back to an internal problem for unexpected bodies", async () => {
    const problem = await Problem.from(new Response("<html>bad gateway</html>", { status: 502 }));
    expect(problem.code).toBe("internal");
    expect(problem.status).toBe(502);
  });
});
