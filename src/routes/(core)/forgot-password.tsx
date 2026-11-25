import { createFileRoute } from "@tanstack/react-router";
import { ForgotPasswordPage } from "#src/features/auth/ForgotPasswordPage.tsx";

export const Route = createFileRoute("/(core)/forgot-password")({
  component: ForgotPasswordPage,
});
