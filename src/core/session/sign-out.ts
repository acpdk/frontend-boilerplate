import { useMutation } from "@tanstack/react-query";
import { api } from "../api/client.ts";

const channel = new BroadcastChannel("session");

export function listenForSignOut(): void {
  channel.onmessage = () => globalThis.location.assign("/sign-in");
}

export function useSignOut() {
  return useMutation({
    mutationFn: () => api.POST("/api/v1/auth/logout"),
    onSettled: () => {
      channel.postMessage("signed-out");
      globalThis.location.assign("/sign-in");
    },
  });
}
