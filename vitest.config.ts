import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    projects: [
      { extends: true, test: { name: "worker", environment: "node", include: ["worker/**/*.test.ts"] } },
      { extends: true, test: { name: "app", environment: "jsdom", include: ["src/**/*.test.{ts,tsx}"] } },
    ],
  },
});
