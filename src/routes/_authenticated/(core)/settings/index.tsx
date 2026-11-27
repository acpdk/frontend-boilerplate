import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "#src/features/account/SettingsPage.tsx";

export const Route = createFileRoute("/_authenticated/(core)/settings/")({
  component: SettingsPage,
});
