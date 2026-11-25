import { queryOptions, useMutation, useQuery } from "@tanstack/react-query";
import { product } from "#src/app/product.ts";
import { api, body } from "#src/core/api/client.ts";
import { erasureDueAt } from "#src/core/api/pending.ts";
import { isProblem } from "#src/core/api/problem.ts";
import { queryClient } from "#src/core/api/query-client.ts";

const PENDING_POLL_MS = 2000;

export const consentsQuery = queryOptions({
  queryKey: ["privacy", "consents"],
  queryFn: () => api.GET("/api/v1/privacy/consents").then(body),
});

export const exportsQuery = queryOptions({
  queryKey: ["privacy", "exports"],
  queryFn: () => api.GET("/api/v1/privacy/exports").then(body),
  refetchInterval: (query) => (query.state.data?.some((item) => item.status === "pending") ? PENDING_POLL_MS : false),
});

export const orgExportsQuery = (orgId: string) =>
  queryOptions({
    queryKey: ["orgs", orgId, "exports"],
    queryFn: () => api.GET("/api/v1/orgs/{org_id}/exports", { params: { path: { org_id: orgId } } }).then(body),
    refetchInterval: (query) => (query.state.data?.some((item) => item.status === "pending") ? PENDING_POLL_MS : false),
  });

export const erasureQuery = queryOptions({
  queryKey: ["privacy", "erasure"],
  queryFn: async () => {
    try {
      return erasureDueAt((await api.GET("/api/v1/privacy/erasure")).data);
    } catch (error) {
      if (isProblem(error, "not-found")) {
        return null;
      }
      throw error;
    }
  },
});

const refresh = (queryKey: readonly string[]) => () => queryClient.invalidateQueries({ queryKey });

export function useConsent(purpose: string): boolean {
  const { data } = useQuery(consentsQuery);
  return data?.find((consent) => consent.purpose === purpose)?.granted ?? false;
}

export const useUpdateConsent = () =>
  useMutation({
    mutationFn: ({ purpose, granted }: { purpose: string; granted: boolean }) =>
      api
        .PUT("/api/v1/privacy/consents", { body: { purpose, granted, policy_version: product.privacyPolicyVersion } })
        .then(body),
    onSuccess: (consents) => queryClient.setQueryData(consentsQuery.queryKey, consents),
  });

export const useRequestExport = () =>
  useMutation({ mutationFn: () => api.POST("/api/v1/privacy/exports"), onSuccess: refresh(exportsQuery.queryKey) });

export const useRequestOrgExport = (orgId: string) =>
  useMutation({
    mutationFn: () => api.POST("/api/v1/orgs/{org_id}/exports", { params: { path: { org_id: orgId } } }),
    onSuccess: refresh(orgExportsQuery(orgId).queryKey),
  });

export const useDownloadExport = () =>
  useMutation({
    mutationFn: async ({ id, orgId }: { id: string; orgId?: string }) => {
      const { data } = orgId
        ? await api.GET("/api/v1/orgs/{org_id}/exports/{id}", {
            params: { path: { org_id: orgId, id } },
            parseAs: "blob",
          })
        : await api.GET("/api/v1/privacy/exports/{id}", { params: { path: { id } }, parseAs: "blob" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(body({ data }));
      link.download = `export-${id}.json`;
      link.click();
      URL.revokeObjectURL(link.href);
    },
  });

export const useScheduleErasure = () =>
  useMutation({ mutationFn: () => api.POST("/api/v1/privacy/erasure"), onSuccess: refresh(erasureQuery.queryKey) });

export const useCancelErasure = () =>
  useMutation({ mutationFn: () => api.DELETE("/api/v1/privacy/erasure"), onSuccess: refresh(erasureQuery.queryKey) });
