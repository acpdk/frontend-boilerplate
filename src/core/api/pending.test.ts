import { describe, expect, it } from "vitest";
import { emailConfirmed, erasure, oidcFinished } from "./pending.ts";

describe("backend bodies without a published schema", () => {
  it("reads email confirmation in the same and in another browser", () => {
    expect(emailConfirmed({ mfa_required: false })).toBe("signed-in");
    expect(emailConfirmed({ login_required: true })).toBe("sign-in-required");
    expect(() => emailConfirmed({ password_required: true })).toThrow();
  });

  it("tells a provider link from a sign-in", () => {
    expect(oidcFinished({ linked: true })).toBe("linked");
    expect(oidcFinished({ mfa_required: true })).toEqual({ mfaRequired: true });
    expect(() => oidcFinished({})).toThrow();
  });

  it("reads scheduled and running erasures", () => {
    expect(erasure({ id: "e", due_at: "2026-12-10T00:00:00Z", status: "scheduled" })).toEqual({
      status: "scheduled",
      dueAt: "2026-12-10T00:00:00Z",
    });
    expect(erasure({ id: "e", due_at: null, status: "in_progress" })).toEqual({
      status: "in_progress",
      dueAt: undefined,
    });
    expect(() => erasure({ id: "e" })).toThrow();
  });
});
