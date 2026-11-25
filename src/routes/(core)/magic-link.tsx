import { createFileRoute } from "@tanstack/react-router";
import { MagicLinkPage } from "#src/features/auth/MagicLinkPage.tsx";

export const Route = createFileRoute("/(core)/magic-link")({
  component: MagicLinkPage,
});
