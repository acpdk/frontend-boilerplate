interface TrustedTypesFactory {
  createPolicy(
    name: string,
    rules: { createScriptURL: (url: string) => string; createHTML: (html: string) => string },
  ): unknown;
}

declare global {
  var trustedTypes: TrustedTypesFactory | undefined;
}

const allowedScripts = new Set([
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit",
  "https://cdn.paddle.com/paddle/v2/paddle.js",
]);

export function installTrustedTypesPolicy(): void {
  globalThis.trustedTypes?.createPolicy("default", {
    createScriptURL: (url) => {
      if (!allowedScripts.has(url)) {
        throw new TypeError(`Script not allowed: ${url}`);
      }
      return url;
    },
    createHTML: (html) => {
      if (html.includes("<")) {
        throw new TypeError("Markup is not allowed");
      }
      return html;
    },
  });
}
