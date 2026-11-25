import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { api } from "#src/core/api/client.ts";
import {
  passwordRequired,
  providers,
  redirectUrl,
  type SessionStarted,
  sessionStarted,
} from "#src/core/api/pending.ts";
import { signInWithPasskey } from "#src/core/passkeys/sign-in.ts";
import { safeNext } from "#src/core/session/next.ts";

const OIDC_RETURN = "oidc-return";

export const providersQuery = queryOptions({
  queryKey: ["auth", "providers"],
  queryFn: () => api.GET("/api/v1/auth/providers").then(({ data }) => providers(data)),
  staleTime: Number.POSITIVE_INFINITY,
});

export const useSignIn = () =>
  useMutation({
    mutationFn: (credentials: { email: string; password: string }) =>
      api.POST("/api/v1/auth/login", { body: credentials }).then(({ data }) => sessionStarted(data)),
  });

export const usePasskeySignIn = () => useMutation({ mutationFn: signInWithPasskey });

export const useSignUp = () =>
  useMutation({
    mutationFn: (account: { name: string; email: string; password: string; locale: string }) =>
      api.POST("/api/v1/auth/signup", { body: account }),
  });

export const useVerifyEmail = () =>
  useMutation({
    mutationFn: (token: string) =>
      api.POST("/api/v1/auth/verify-email", { body: { token } }).then(({ data }) => passwordRequired(data)),
  });

export const useRequestMagicLink = () =>
  useMutation({ mutationFn: (email: string) => api.POST("/api/v1/auth/magic-link", { body: { email } }) });

export const useVerifyMagicLink = () =>
  useMutation({
    mutationFn: (token: string) =>
      api.POST("/api/v1/auth/magic-link/verify", { body: { token } }).then(({ data }) => sessionStarted(data)),
  });

export const useForgotPassword = () =>
  useMutation({ mutationFn: (email: string) => api.POST("/api/v1/auth/password/forgot", { body: { email } }) });

export const useResetPassword = () =>
  useMutation({
    mutationFn: (input: { token: string; password: string }) =>
      api.POST("/api/v1/auth/password/reset", { body: input }),
  });

export const useSecondFactor = () =>
  useMutation({
    mutationFn: ({ kind, code }: { kind: "totp" | "recovery"; code: string }) =>
      api.POST(`/api/v1/auth/mfa/${kind}`, { body: { code } }).then(({ data }) => sessionStarted(data)),
  });

export const useOidcStart = () =>
  useMutation({
    mutationFn: async ({ provider, next }: { provider: string; next: string }) => {
      const { data } = await api.POST("/api/v1/auth/oidc/{provider}/start", { params: { path: { provider } } });
      rememberOidcReturn(next);
      globalThis.location.assign(redirectUrl(data));
    },
  });

export const useOidcFinish = () =>
  useMutation({
    mutationFn: ({ provider, code, state }: { provider: string; code: string; state: string }) =>
      api
        .POST("/api/v1/auth/oidc/{provider}/finish", { params: { path: { provider } }, body: { code, state } })
        .then(({ data }) => sessionStarted(data)),
  });

export function rememberOidcReturn(path: string): void {
  try {
    sessionStorage.setItem(OIDC_RETURN, path);
  } catch {}
}

export function takeOidcReturn(): string {
  try {
    const path = sessionStorage.getItem(OIDC_RETURN);
    sessionStorage.removeItem(OIDC_RETURN);
    return safeNext(path);
  } catch {
    return "/";
  }
}

export function useCompleteSignIn() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return ({ mfaRequired }: SessionStarted, next: string) => {
    queryClient.removeQueries();
    if (mfaRequired) {
      void router.navigate({ to: "/mfa", search: { next } });
    } else {
      router.history.push(next);
    }
  };
}
