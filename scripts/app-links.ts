import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const APP_PATHS = ["/verify-email", "/reset-password", "/magic-link", "/accept-invitation", "/auth/callback/*"];
const APPLE_APP_ID = /^[A-Z0-9]{10}\.[A-Za-z0-9.-]+$/;
const ANDROID_PACKAGE = /^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/;
const FINGERPRINT = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;

export interface AppLinksConfig {
  appleAppIds?: string | undefined;
  androidPackage?: string | undefined;
  androidFingerprints?: string | undefined;
}

const list = (value: string | undefined) =>
  (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const checked = (values: string[], pattern: RegExp, name: string) => {
  const invalid = values.find((value) => !pattern.test(value));
  if (invalid !== undefined) {
    throw new Error(`${name}: invalid value ${invalid}`);
  }
  return values;
};

export function appLinkFiles(config: AppLinksConfig): Record<string, string> {
  const files: Record<string, string> = {};
  const apple = checked(list(config.appleAppIds), APPLE_APP_ID, "APP_LINKS_APPLE_APP_IDS");
  if (apple.length > 0) {
    files["apple-app-site-association"] = JSON.stringify({
      applinks: { details: [{ appIDs: apple, components: APP_PATHS.map((path) => ({ "/": path })) }] },
      webcredentials: { apps: apple },
    });
  }
  const fingerprints = checked(list(config.androidFingerprints), FINGERPRINT, "APP_LINKS_ANDROID_FINGERPRINTS");
  const pkg = config.androidPackage?.trim() ?? "";
  if (pkg !== "" || fingerprints.length > 0) {
    checked([pkg], ANDROID_PACKAGE, "APP_LINKS_ANDROID_PACKAGE");
    if (fingerprints.length === 0) {
      throw new Error("APP_LINKS_ANDROID_FINGERPRINTS: at least one signing certificate fingerprint is required");
    }
    files["assetlinks.json"] = JSON.stringify([
      {
        relation: ["delegate_permission/common.handle_all_urls", "delegate_permission/common.get_login_creds"],
        target: { namespace: "android_app", package_name: pkg, sha256_cert_fingerprints: fingerprints },
      },
    ]);
  }
  return files;
}

if (import.meta.main) {
  const directory = new URL("../dist/.well-known/", import.meta.url).pathname;
  const files = appLinkFiles({
    appleAppIds: process.env.APP_LINKS_APPLE_APP_IDS,
    androidPackage: process.env.APP_LINKS_ANDROID_PACKAGE,
    androidFingerprints: process.env.APP_LINKS_ANDROID_FINGERPRINTS,
  });
  mkdirSync(directory, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(directory, name), content);
  }
}
