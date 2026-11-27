import { createFileRoute } from "@tanstack/react-router";
import { TwoFactorPage } from "#src/features/account/TwoFactorPage.tsx";

export const Route = createFileRoute("/_authenticated/(core)/settings/two-factor")({
  component: TwoFactorPage,
});
