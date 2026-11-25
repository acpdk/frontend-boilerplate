import { createFileRoute } from "@tanstack/react-router";
import { OidcCallbackPage } from "#src/features/auth/OidcCallbackPage.tsx";

export const Route = createFileRoute("/(core)/auth/callback/$provider")({
  component: function OidcCallbackRoute() {
    return <OidcCallbackPage provider={Route.useParams().provider} />;
  },
});
