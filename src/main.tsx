import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { queryClient } from "./core/api/query-client.ts";
import { loadLocale } from "./core/i18n/messages.ts";
import { listenForSignOut } from "./core/session/sign-out.ts";
import { router } from "./router.tsx";
import "./styles.css";

await loadLocale();
listenForSignOut();

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>,
  );
}
