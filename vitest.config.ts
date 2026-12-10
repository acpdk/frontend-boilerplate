import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}", "scripts/**/*.ts"],
      exclude: ["**/*.test.{ts,tsx}", "src/routeTree.gen.ts", "src/core/api/schema.d.ts"],
      // A floor just under today's figures, raised as tests are added; see docs/debt.md.
      thresholds: { lines: 8, statements: 8, branches: 11, functions: 4 },
    },
  },
});
