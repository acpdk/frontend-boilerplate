import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { queryClient } from "./core/api/query-client.ts";
import { Localized } from "./core/i18n/Localized.tsx";
import { loadLocale } from "./core/i18n/messages.ts";
import { installTrustedTypesPolicy } from "./core/security/trusted-types.ts";
import { listenForSignOut } from "./core/session/sign-out.ts";
import { captureUrlSecrets } from "./core/session/url-secrets.ts";
import { applyTheme, savedTheme } from "./core/ui/theme.ts";
import { router } from "./router.tsx";
import "./styles.css";

captureUrlSecrets(globalThis.location, globalThis.history);
installTrustedTypesPolicy();
applyTheme(savedTheme());
await loadLocale();
listenForSignOut();

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <Localized>
          <RouterProvider router={router} />
        </Localized>
      </QueryClientProvider>
    </StrictMode>,
  );
}
