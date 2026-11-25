import { describe, expect, it } from "vitest";
import { safeNext, signInPath } from "./next.ts";

describe("safeNext", () => {
  it.each([
    ["/o/123/settings?tab=a", "/o/123/settings?tab=a"],
    ["/", "/"],
  ])("keeps %s", (value, expected) => {
    expect(safeNext(value)).toBe(expected);
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "relative",
    undefined,
    42,
  ])("rejects %s", (value) => {
    expect(safeNext(value)).toBe("/");
  });
});

describe("signInPath", () => {
  it("returns to the current page after signing in", () => {
    expect(signInPath({ pathname: "/o/1", search: "?a=b" })).toBe("/sign-in?next=%2Fo%2F1%3Fa%3Db");
  });

  it("omits next for the home page", () => {
    expect(signInPath({ pathname: "/", search: "" })).toBe("/sign-in");
  });
});
