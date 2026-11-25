import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "#src/app/features/home/HomePage.tsx";

export const Route = createFileRoute("/_authenticated/(app)/")({
  component: HomePage,
});
