import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  use: {
    baseURL: "http://localhost:4173"
  },
  webServer: {
    command:
      "pnpm --filter @photo-organizer/web build && pnpm --filter @photo-organizer/web preview --host localhost --port 4173 --strictPort",
    port: 4173,
    reuseExistingServer: false
  }
});
