import { queryOptions } from "@tanstack/react-query";
import { api } from "../api/client.ts";
import { linkedProviders, redirectUrl } from "../api/pending.ts";
import { safeNext } from "./next.ts";

const RETURN_KEY = "oidc-return";

export const linkedProvidersQuery = queryOptions({
  queryKey: ["auth", "linked"],
  queryFn: () => api.GET("/api/v1/auth/oidc").then(({ data }) => linkedProviders(data)),
});

export async function startOidc(provider: string, returnTo: string, mode: "start" | "link" = "start"): Promise<void> {
  const params = { params: { path: { provider } } };
  const { data } =
    mode === "link"
      ? await api.POST("/api/v1/auth/oidc/{provider}/link", params)
      : await api.POST("/api/v1/auth/oidc/{provider}/start", params);
  try {
    sessionStorage.setItem(RETURN_KEY, returnTo);
  } catch {}
  globalThis.location.assign(redirectUrl(data));
}

export function takeOidcReturn(): string {
  try {
    const path = sessionStorage.getItem(RETURN_KEY);
    sessionStorage.removeItem(RETURN_KEY);
    return safeNext(path);
  } catch {
    return "/";
  }
}

export const providerName = (provider: string): string => provider.charAt(0).toUpperCase() + provider.slice(1);
