import { createFileRoute } from "@tanstack/react-router";
import { SettingsLayout } from "#src/features/account/SettingsLayout.tsx";

export const Route = createFileRoute("/_authenticated/(core)/settings")({
  component: SettingsLayout,
});
