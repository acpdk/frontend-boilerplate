import { infiniteQueryOptions, queryOptions, useMutation } from "@tanstack/react-query";
import { api, body } from "#src/core/api/client.ts";
import { ceremony, linkedProviders, recoveryCodes, redirectUrl, totpSetup } from "#src/core/api/pending.ts";
import { queryClient } from "#src/core/api/query-client.ts";
import { createPasskey } from "#src/core/passkeys/webauthn.ts";
import { meQuery } from "#src/core/session/queries.ts";
import { rememberOidcReturn } from "../auth/queries.ts";

const SECURITY_LOG_PAGE = 20;

export const sessionsQuery = queryOptions({
  queryKey: ["auth", "sessions"],
  queryFn: () => api.GET("/api/v1/auth/sessions").then(body),
});

export const passkeysQuery = queryOptions({
  queryKey: ["auth", "passkeys"],
  queryFn: () => api.GET("/api/v1/auth/passkeys").then(body),
});

export const linkedProvidersQuery = queryOptions({
  queryKey: ["auth", "linked"],
  queryFn: () => api.GET("/api/v1/auth/oidc").then(({ data }) => linkedProviders(data)),
});

export const securityLogQuery = infiniteQueryOptions({
  queryKey: ["me", "security-log"],
  queryFn: ({ pageParam }) =>
    api.GET("/api/v1/me/security-log", { params: { query: { limit: SECURITY_LOG_PAGE, ...pageParam } } }).then(body),
  initialPageParam: {},
  getNextPageParam: (page) => {
    const last = page.at(-1);
    return page.length === SECURITY_LOG_PAGE && last ? { before: last.at } : undefined;
  },
});

const refresh = (queryKey: readonly string[]) => () => queryClient.invalidateQueries({ queryKey });

export const useUpdateProfile = () =>
  useMutation({
    mutationFn: (changes: { name?: string; locale?: string }) => api.PATCH("/api/v1/me", { body: changes }),
    onSuccess: refresh(meQuery.queryKey),
  });

export const useChangePassword = () =>
  useMutation({
    mutationFn: (input: { current_password?: string; new_password: string }) =>
      api.POST("/api/v1/auth/password", { body: input }),
    onSuccess: refresh(sessionsQuery.queryKey),
  });

export const useStartTotp = () =>
  useMutation({ mutationFn: () => api.POST("/api/v1/auth/totp").then(({ data }) => totpSetup(data)) });

export const useConfirmTotp = () =>
  useMutation({
    mutationFn: (code: string) =>
      api.POST("/api/v1/auth/totp/confirm", { body: { code } }).then(({ data }) => recoveryCodes(data)),
  });

export const useDisableTotp = () =>
  useMutation({ mutationFn: () => api.DELETE("/api/v1/auth/totp"), onSuccess: refresh(["me"]) });

export const useAddPasskey = () =>
  useMutation({
    mutationFn: async (name: string) => {
      const start = ceremony((await api.POST("/api/v1/auth/passkeys/register/start")).data);
      const credential = await createPasskey(start.options);
      await api.POST("/api/v1/auth/passkeys/register/finish", { body: { ceremony_id: start.id, name, credential } });
    },
    onSuccess: refresh(passkeysQuery.queryKey),
  });

export const useRemovePasskey = () =>
  useMutation({
    mutationFn: (id: string) => api.DELETE("/api/v1/auth/passkeys/{id}", { params: { path: { id } } }),
    onSuccess: refresh(passkeysQuery.queryKey),
  });

export const useRevokeSession = () =>
  useMutation({
    mutationFn: (id: string) => api.DELETE("/api/v1/auth/sessions/{id}", { params: { path: { id } } }),
    onSuccess: refresh(sessionsQuery.queryKey),
  });

export const useRevokeOtherSessions = () =>
  useMutation({ mutationFn: () => api.DELETE("/api/v1/auth/sessions"), onSuccess: refresh(sessionsQuery.queryKey) });

export const useLinkProvider = () =>
  useMutation({
    mutationFn: async (provider: string) => {
      const { data } = await api.POST("/api/v1/auth/oidc/{provider}/link", { params: { path: { provider } } });
      rememberOidcReturn("/settings/security");
      globalThis.location.assign(redirectUrl(data));
    },
  });

export const useUnlinkProvider = () =>
  useMutation({
    mutationFn: (provider: string) => api.DELETE("/api/v1/auth/oidc/{provider}", { params: { path: { provider } } }),
    onSuccess: refresh(linkedProvidersQuery.queryKey),
  });
