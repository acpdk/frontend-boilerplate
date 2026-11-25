import { createFileRoute } from "@tanstack/react-router";
import { safeNext } from "#src/core/session/next.ts";
import { SignInPage } from "#src/features/auth/SignInPage.tsx";

export const Route = createFileRoute("/(core)/sign-in")({
  validateSearch: (search) => ({ next: safeNext(search.next) }),
  component: function SignInRoute() {
    return <SignInPage next={Route.useSearch().next} />;
  },
});
