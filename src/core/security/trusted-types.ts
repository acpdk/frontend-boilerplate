interface TrustedTypesFactory {
  createPolicy(name: string, rules: { createScriptURL: (url: string) => string }): unknown;
}

declare global {
  var trustedTypes: TrustedTypesFactory | undefined;
}

const allowedScripts = new Set(["https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"]);

export function installTrustedTypesPolicy(): void {
  globalThis.trustedTypes?.createPolicy("default", {
    createScriptURL: (url) => {
      if (!allowedScripts.has(url)) {
        throw new TypeError(`Script not allowed: ${url}`);
      }
      return url;
    },
  });
}
