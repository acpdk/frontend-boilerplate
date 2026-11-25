import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordPage } from "#src/features/auth/ResetPasswordPage.tsx";

export const Route = createFileRoute("/(core)/reset-password")({
  component: ResetPasswordPage,
});
