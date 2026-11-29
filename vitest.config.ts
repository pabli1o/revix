import { defineConfig } from "vitest/config";
import path from "node:path";

// Mirrors tsconfig.json's "@/*": ["./*"] — needed so a test file can
// import from "@/..." (e.g. to exercise an API route handler with its
// dependencies mocked via vi.mock("@/lib/...")), the same way the app
// code itself does everywhere outside this one plain `vitest run` config.
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
