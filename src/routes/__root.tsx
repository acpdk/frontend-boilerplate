import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import { RecoveryDialog } from "#src/core/session/RecoveryDialog.tsx";
import { ErrorPage } from "#src/core/ui/ErrorPage.tsx";
import { NotFoundPage } from "#src/core/ui/NotFoundPage.tsx";
import { Toaster } from "#src/core/ui/Toast.tsx";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: function Root() {
    return (
      <>
        <Outlet />
        <RecoveryDialog />
        <Toaster />
      </>
    );
  },
  errorComponent: ErrorPage,
  notFoundComponent: NotFoundPage,
});
