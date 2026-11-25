import { createFileRoute } from "@tanstack/react-router";
import { safeNext } from "#src/core/session/next.ts";
import { MfaPage } from "#src/features/auth/MfaPage.tsx";

export const Route = createFileRoute("/(core)/mfa")({
  validateSearch: (search) => ({ next: safeNext(search.next) }),
  component: function MfaRoute() {
    return <MfaPage next={Route.useSearch().next} />;
  },
});
