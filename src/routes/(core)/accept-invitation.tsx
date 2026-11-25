import { createFileRoute } from "@tanstack/react-router";
import { AcceptInvitationPage } from "#src/features/orgs/AcceptInvitationPage.tsx";

export const Route = createFileRoute("/(core)/accept-invitation")({
  component: AcceptInvitationPage,
});
