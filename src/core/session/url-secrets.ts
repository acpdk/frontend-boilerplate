export interface OidcCallback {
  code: string;
  state: string;
}

let captured: { path: string; token: string | undefined; oidc: OidcCallback | undefined } | undefined;

export function captureUrlSecrets(location: Location, history: History): void {
  const token = new URLSearchParams(location.hash.slice(1)).get("token") ?? undefined;
  const query = new URLSearchParams(location.search);
  const code = query.get("code");
  const state = query.get("state");
  const oidc = location.pathname.startsWith("/auth/callback/") && code && state ? { code, state } : undefined;
  captured = { path: location.pathname, token, oidc };
  if (token !== undefined || oidc !== undefined) {
    history.replaceState(history.state, "", location.pathname);
  }
}

const here = () => (captured?.path === globalThis.location.pathname ? captured : undefined);

export const urlToken = (): string | undefined => here()?.token;

export const oidcCallback = (): OidcCallback | undefined => here()?.oidc;
