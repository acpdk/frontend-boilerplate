import { describe, expect, it } from "vitest";
import { appLinkFiles } from "./app-links.ts";

const FINGERPRINT = Array.from({ length: 32 }, () => "AB").join(":");

describe("appLinkFiles", () => {
  it("writes nothing without a mobile app", () => {
    expect(appLinkFiles({})).toEqual({});
  });

  it("associates the app paths and passkeys with an iOS app", () => {
    const files = appLinkFiles({ appleAppIds: "ABCDE12345.com.example.app" });
    const association = JSON.parse(files["apple-app-site-association"] ?? "");
    expect(association.webcredentials.apps).toEqual(["ABCDE12345.com.example.app"]);
    expect(association.applinks.details[0].components).toContainEqual({ "/": "/auth/callback/*" });
    expect(association.applinks.details[0].components).toContainEqual({ "/": "/verify-email" });
  });

  it("associates links and credentials with an Android app", () => {
    const files = appLinkFiles({
      androidPackage: "com.example.app",
      androidFingerprints: `${FINGERPRINT}, ${FINGERPRINT}`,
    });
    const [statement] = JSON.parse(files["assetlinks.json"] ?? "");
    expect(statement.relation).toEqual([
      "delegate_permission/common.handle_all_urls",
      "delegate_permission/common.get_login_creds",
    ]);
    expect(statement.target.package_name).toBe("com.example.app");
    expect(statement.target.sha256_cert_fingerprints).toHaveLength(2);
  });

  it("refuses malformed values instead of publishing them", () => {
    expect(() => appLinkFiles({ appleAppIds: "com.example.app" })).toThrow(/APP_LINKS_APPLE_APP_IDS/);
    expect(() => appLinkFiles({ androidPackage: "com.example.app", androidFingerprints: "ab:cd" })).toThrow(
      /APP_LINKS_ANDROID_FINGERPRINTS/,
    );
    expect(() => appLinkFiles({ androidPackage: "com.example.app" })).toThrow(/at least one/);
    expect(() => appLinkFiles({ androidFingerprints: FINGERPRINT })).toThrow(/APP_LINKS_ANDROID_PACKAGE/);
  });
});
