import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": dirname(fileURLToPath(import.meta.url)),
    },
  },
  test: {
    environment: "node",
    passWithNoTests: true,
    // Starting PGlite and running every migration in beforeAll can outlast the 10s
    // default while the property tests load the CPU in parallel.
    hookTimeout: 30_000,
    // A test that imports a route module imports most of Next with it, which on a loaded
    // machine can take longer than the 5s default. Two tests failed that way, intermittently
    // and for no reason of their own; a suite that fails at random is a suite nobody reads.
    testTimeout: 30_000,
  },
});
