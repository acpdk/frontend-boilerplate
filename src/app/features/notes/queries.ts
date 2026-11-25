import { queryOptions, useMutation } from "@tanstack/react-query";
import { api, body } from "#src/core/api/client.ts";
import { queryClient } from "#src/core/api/query-client.ts";

export const NOTES_READ = "notes.read";
export const NOTES_WRITE = "notes.write";

export const notesQuery = (orgId: string) =>
  queryOptions({
    queryKey: ["orgs", orgId, "notes"],
    queryFn: () => api.GET("/api/v1/orgs/{org_id}/notes", { params: { path: { org_id: orgId } } }).then(body),
  });

const refresh = (orgId: string) => () => queryClient.invalidateQueries({ queryKey: notesQuery(orgId).queryKey });

export const useCreateNote = (orgId: string) =>
  useMutation({
    mutationFn: (text: string) =>
      api.POST("/api/v1/orgs/{org_id}/notes", { params: { path: { org_id: orgId } }, body: { body: text } }),
    onSuccess: refresh(orgId),
  });

export const useDeleteNote = (orgId: string) =>
  useMutation({
    mutationFn: (id: string) =>
      api.DELETE("/api/v1/orgs/{org_id}/notes/{id}", { params: { path: { org_id: orgId, id } } }),
    onSuccess: refresh(orgId),
  });
