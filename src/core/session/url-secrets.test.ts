import { afterEach, describe, expect, it, vi } from "vitest";
import { captureUrlSecrets, oidcCallback, urlToken } from "./url-secrets.ts";

function capture(href: string) {
  const url = new URL(href);
  vi.stubGlobal("location", { pathname: url.pathname });
  const history = { state: null, replaceState: vi.fn() } as unknown as History;
  captureUrlSecrets({ pathname: url.pathname, search: url.search, hash: url.hash } as Location, history);
  return history.replaceState;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("captureUrlSecrets", () => {
  it("takes the fragment token and removes it from the address bar", () => {
    const replaceState = capture("https://app.example.com/verify-email#token=abc");
    expect(urlToken()).toBe("abc");
    expect(replaceState).toHaveBeenCalledWith(null, "", "/verify-email");
  });

  it("gives the token only to the page it was sent to", () => {
    capture("https://app.example.com/verify-email#token=abc");
    vi.stubGlobal("location", { pathname: "/accept-invitation" });
    expect(urlToken()).toBeUndefined();
  });

  it("takes OIDC parameters only on callback routes", () => {
    capture("https://app.example.com/auth/callback/google?code=c&state=s");
    expect(oidcCallback()).toEqual({ code: "c", state: "s" });
    capture("https://app.example.com/sign-in?code=c&state=s");
    expect(oidcCallback()).toBeUndefined();
  });

  it("leaves clean URLs untouched", () => {
    expect(capture("https://app.example.com/settings?tab=a")).not.toHaveBeenCalled();
  });
});
