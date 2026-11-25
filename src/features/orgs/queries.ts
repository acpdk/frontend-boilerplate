import { infiniteQueryOptions, queryOptions, useMutation } from "@tanstack/react-query";
import { api, body } from "#src/core/api/client.ts";
import { acceptedOrgId, createdApiKey, createdId } from "#src/core/api/pending.ts";
import { queryClient } from "#src/core/api/query-client.ts";

const AUDIT_LOG_PAGE = 20;

const path = (orgId: string) => ({ params: { path: { org_id: orgId } } });

export const orgsQuery = queryOptions({
  queryKey: ["orgs"],
  queryFn: () => api.GET("/api/v1/orgs").then(body),
});

export const orgQuery = (orgId: string) =>
  queryOptions({
    queryKey: ["orgs", orgId],
    queryFn: () => api.GET("/api/v1/orgs/{org_id}", path(orgId)).then(body),
  });

export const membersQuery = (orgId: string) =>
  queryOptions({
    queryKey: ["orgs", orgId, "members"],
    queryFn: () => api.GET("/api/v1/orgs/{org_id}/members", path(orgId)).then(body),
  });

export const invitationsQuery = (orgId: string) =>
  queryOptions({
    queryKey: ["orgs", orgId, "invitations"],
    queryFn: () => api.GET("/api/v1/orgs/{org_id}/invitations", path(orgId)).then(body),
  });

export const rolesQuery = (orgId: string) =>
  queryOptions({
    queryKey: ["orgs", orgId, "roles"],
    queryFn: () => api.GET("/api/v1/orgs/{org_id}/roles", path(orgId)).then(body),
  });

export const apiKeysQuery = (orgId: string) =>
  queryOptions({
    queryKey: ["orgs", orgId, "api-keys"],
    queryFn: () => api.GET("/api/v1/orgs/{org_id}/api-keys", path(orgId)).then(body),
  });

export const auditLogQuery = (orgId: string) =>
  infiniteQueryOptions({
    queryKey: ["orgs", orgId, "audit-log"],
    queryFn: ({ pageParam }) =>
      api
        .GET("/api/v1/orgs/{org_id}/audit-log", {
          params: { path: { org_id: orgId }, query: { limit: AUDIT_LOG_PAGE, ...pageParam } },
        })
        .then(body),
    initialPageParam: {},
    getNextPageParam: (page) => {
      const last = page.at(-1);
      return page.length === AUDIT_LOG_PAGE && last ? { before: last.at } : undefined;
    },
  });

const refresh = (queryKey: readonly string[]) => () => queryClient.invalidateQueries({ queryKey });

export const useCreateOrg = () =>
  useMutation({
    mutationFn: (name: string) => api.POST("/api/v1/orgs", { body: { name } }).then(({ data }) => createdId(data)),
    onSuccess: refresh(orgsQuery.queryKey),
  });

export const useUpdateOrg = (orgId: string) =>
  useMutation({
    mutationFn: (changes: { name?: string; require_mfa?: boolean; require_device_bound_admins?: boolean }) =>
      api.PATCH("/api/v1/orgs/{org_id}", { ...path(orgId), body: changes }),
    onSuccess: refresh(["orgs"]),
  });

export const useDeleteOrg = (orgId: string) =>
  useMutation({
    mutationFn: () => api.DELETE("/api/v1/orgs/{org_id}", path(orgId)),
    onSuccess: () => queryClient.removeQueries({ queryKey: ["orgs"] }),
  });

export const useTransferOrg = (orgId: string) =>
  useMutation({
    mutationFn: (userId: string) =>
      api.POST("/api/v1/orgs/{org_id}/transfer", { ...path(orgId), body: { user_id: userId } }),
    onSuccess: refresh(["orgs"]),
  });

export const useChangeRole = (orgId: string) =>
  useMutation({
    mutationFn: ({ userId, roleId }: { userId: string; roleId: string }) =>
      api.PATCH("/api/v1/orgs/{org_id}/members/{user_id}", {
        params: { path: { org_id: orgId, user_id: userId } },
        body: { role_id: roleId },
      }),
    onSuccess: refresh(["orgs", orgId]),
  });

export const useRemoveMember = (orgId: string) =>
  useMutation({
    mutationFn: (userId: string) =>
      api.DELETE("/api/v1/orgs/{org_id}/members/{user_id}", { params: { path: { org_id: orgId, user_id: userId } } }),
    onSuccess: refresh(["orgs"]),
  });

export const useInvite = (orgId: string) =>
  useMutation({
    mutationFn: (invite: { email: string; role_id: string }) =>
      api.POST("/api/v1/orgs/{org_id}/invitations", { ...path(orgId), body: invite }),
    onSuccess: refresh(invitationsQuery(orgId).queryKey),
  });

export const useRevokeInvitation = (orgId: string) =>
  useMutation({
    mutationFn: (id: string) =>
      api.DELETE("/api/v1/orgs/{org_id}/invitations/{id}", { params: { path: { org_id: orgId, id } } }),
    onSuccess: refresh(invitationsQuery(orgId).queryKey),
  });

export const useSaveRole = (orgId: string) =>
  useMutation({
    mutationFn: ({ id, name, permissions }: { id?: string; name: string; permissions: string[] }) =>
      id
        ? api.PATCH("/api/v1/orgs/{org_id}/roles/{role_id}", {
            params: { path: { org_id: orgId, role_id: id } },
            body: { name, permissions },
          })
        : api.POST("/api/v1/orgs/{org_id}/roles", { ...path(orgId), body: { name, permissions } }),
    onSuccess: refresh(["orgs", orgId]),
  });

export const useDeleteRole = (orgId: string) =>
  useMutation({
    mutationFn: (roleId: string) =>
      api.DELETE("/api/v1/orgs/{org_id}/roles/{role_id}", { params: { path: { org_id: orgId, role_id: roleId } } }),
    onSuccess: refresh(rolesQuery(orgId).queryKey),
  });

export const useCreateApiKey = (orgId: string) =>
  useMutation({
    mutationFn: (key: { name: string; permissions: string[]; expires_in_days?: number }) =>
      api.POST("/api/v1/orgs/{org_id}/api-keys", { ...path(orgId), body: key }).then(({ data }) => createdApiKey(data)),
    onSuccess: refresh(apiKeysQuery(orgId).queryKey),
  });

export const useRevokeApiKey = (orgId: string) =>
  useMutation({
    mutationFn: (id: string) =>
      api.DELETE("/api/v1/orgs/{org_id}/api-keys/{id}", { params: { path: { org_id: orgId, id } } }),
    onSuccess: refresh(apiKeysQuery(orgId).queryKey),
  });

export const useAcceptInvitation = () =>
  useMutation({
    mutationFn: (token: string) =>
      api.POST("/api/v1/invitations/accept", { body: { token } }).then(({ data }) => acceptedOrgId(data)),
    onSuccess: refresh(orgsQuery.queryKey),
  });
