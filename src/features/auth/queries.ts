import { useMutation } from "@tanstack/react-query";
import { api } from "#src/core/api/client.ts";
import { sessionStarted } from "#src/core/api/pending.ts";

export interface Credentials {
  email: string;
  password: string;
}

export function useSignIn() {
  return useMutation({
    mutationFn: (credentials: Credentials) =>
      api.POST("/api/v1/auth/login", { body: credentials }).then(({ data }) => sessionStarted(data)),
  });
}
