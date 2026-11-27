import { createRouter } from "@tanstack/react-router";
import { queryClient } from "./core/api/query-client.ts";
import { m } from "./core/i18n/messages.ts";
import { routeTree } from "./routeTree.gen.ts";

export const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: "intent",
  defaultPreloadStaleTime: 0,
  defaultPendingComponent: () => (
    <div className="loading" role="status">
      <span className="spinner" />
      <span>{m.common_loading}</span>
    </div>
  ),
  scrollRestoration: true,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
  interface StaticDataRouteOption {
    page?: boolean;
  }
}
