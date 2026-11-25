import { afterEach, describe, expect, it, vi } from "vitest";
import { installTrustedTypesPolicy } from "./trusted-types.ts";

type Rules = { createScriptURL: (url: string) => string; createHTML: (html: string) => string };

function install(): Rules {
  let rules: Rules | undefined;
  vi.stubGlobal("trustedTypes", { createPolicy: (_: string, given: Rules) => (rules = given) });
  installTrustedTypesPolicy();
  if (!rules) {
    throw new Error("policy not created");
  }
  return rules;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("default Trusted Types policy", () => {
  it("allows only the known third-party scripts", () => {
    const rules = install();
    expect(rules.createScriptURL("https://cdn.paddle.com/paddle/v2/paddle.js")).toBe(
      "https://cdn.paddle.com/paddle/v2/paddle.js",
    );
    expect(() => rules.createScriptURL("https://evil.example/x.js")).toThrow();
  });

  it("allows text without markup and rejects any tag", () => {
    const rules = install();
    expect(rules.createHTML("@keyframes rotate { 0% { opacity: 0 } }")).toContain("keyframes");
    expect(() => rules.createHTML('<img src=x onerror="alert(1)">')).toThrow();
  });
});
