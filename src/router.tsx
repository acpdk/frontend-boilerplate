import { createRouter } from "@tanstack/react-router";
import { queryClient } from "./core/api/query-client.ts";
import { m } from "./core/i18n/messages.ts";
import { routeTree } from "./routeTree.gen.ts";

export const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: "intent",
  defaultPreloadStaleTime: 0,
  defaultPendingComponent: () => <p className="p-6 text-muted">{m.common_loading}</p>,
  scrollRestoration: true,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
