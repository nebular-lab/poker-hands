import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  use: {
    baseURL: process.env.E2E_BASE_URL || "http://localhost:3001",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },

  projects: [
    // Setup project for authentication
    {
      name: "setup",
      testMatch: /.*\.setup\.ts/,
    },

    // Unauthenticated tests (no dependencies)
    {
      name: "unauthenticated",
      testMatch: [
        "**/static-pages.spec.ts",
        "**/unauthenticated.spec.ts",
        "**/responsive.spec.ts",
      ],
      use: { ...devices["Desktop Chrome"] },
    },

    // Authenticated tests (depend on setup)
    {
      name: "authenticated",
      testMatch: [
        "**/login.spec.ts",
        "**/register.spec.ts",
        "**/user-page.spec.ts",
        "**/user-menu.spec.ts",
        "**/logout.spec.ts",
        "**/session.spec.ts",
        "**/navigation.spec.ts",
      ],
      use: {
        ...devices["Desktop Chrome"],
        storageState: "e2e/.auth/user.json",
      },
      dependencies: ["setup"],
    },
  ],

  webServer: {
    command: "pnpm run build:test && pnpm run start:test",
    url: "http://localhost:3001",
    reuseExistingServer: !process.env.CI,
    timeout: 180 * 1000, // ビルド時間を考慮して延長
  },
});
