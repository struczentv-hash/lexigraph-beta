import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Preserve the pre-Vitest-5 default; don't change mock call history behavior implicitly.
    clearMocks: false,
  },
});
