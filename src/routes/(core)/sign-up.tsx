import { createFileRoute } from "@tanstack/react-router";
import { SignUpPage } from "#src/features/auth/SignUpPage.tsx";

export const Route = createFileRoute("/(core)/sign-up")({
  component: SignUpPage,
});
