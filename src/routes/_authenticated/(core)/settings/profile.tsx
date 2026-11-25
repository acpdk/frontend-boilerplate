import { createFileRoute } from "@tanstack/react-router";
import { ProfilePage } from "#src/features/account/ProfilePage.tsx";

export const Route = createFileRoute("/_authenticated/(core)/settings/profile")({
  component: ProfilePage,
});
