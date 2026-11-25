import { createFileRoute } from "@tanstack/react-router";
import { VerifyEmailPage } from "#src/features/auth/VerifyEmailPage.tsx";

export const Route = createFileRoute("/(core)/verify-email")({
  component: VerifyEmailPage,
});
