export interface OidcCallback {
  code: string;
  state: string;
}

let token: string | undefined;
let oidc: OidcCallback | undefined;

export function captureUrlSecrets(location: Location, history: History): void {
  const fragment = new URLSearchParams(location.hash.slice(1));
  const query = new URLSearchParams(location.search);
  token = fragment.get("token") ?? undefined;
  const code = query.get("code");
  const state = query.get("state");
  oidc = location.pathname.startsWith("/auth/callback/") && code && state ? { code, state } : undefined;
  if (token !== undefined || oidc !== undefined) {
    history.replaceState(history.state, "", location.pathname);
  }
}

export const urlToken = (): string | undefined => token;

export const oidcCallback = (): OidcCallback | undefined => oidc;
