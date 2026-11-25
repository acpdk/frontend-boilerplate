import { queryOptions } from "@tanstack/react-query";
import { api, body } from "../api/client.ts";

export const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: () => api.GET("/api/v1/me").then(body),
});
