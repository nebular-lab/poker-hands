import fs from "node:fs";
import path from "node:path";
import { test as setup } from "@playwright/test";

const authFile = path.join(__dirname, ".auth/user.json");

/**
 * Authentication Setup
 *
 * This setup authenticates a user via Google OAuth and saves the session state.
 * The saved state is reused by authenticated tests.
 *
 * For CI/CD, you have two options:
 *
 * Option 1: Pre-authenticated state file
 * - Run tests locally with `pnpm test:e2e:headed` to generate .auth/user.json
 * - Store the file securely (e.g., CI secrets)
 * - Restore the file before running tests in CI
 *
 * Option 2: Email/Password authentication (if enabled in Supabase)
 * - Enable email/password auth in Supabase for test environment
 * - Use environment variables for test credentials
 */

setup("authenticate", async ({ page }) => {
  // Check if we already have a valid auth state
  if (fs.existsSync(authFile)) {
    const stats = fs.statSync(authFile);
    const hoursSinceModified = (Date.now() - stats.mtimeMs) / (1000 * 60 * 60);

    // Reuse existing auth if less than 12 hours old
    if (hoursSinceModified < 12) {
      console.log("Using existing auth state (less than 12 hours old)");
      return;
    }
  }

  // Navigate to home page
  await page.goto("/home");

  // Check if already authenticated
  const userMenuButton = page.locator('button:has([data-lucide="user"])');
  const isAuthenticated = await userMenuButton.isVisible().catch(() => false);

  if (isAuthenticated) {
    console.log("Already authenticated, saving state");
    await page.context().storageState({ path: authFile });
    return;
  }

  // For headless mode without existing auth, create empty auth state
  // This allows unauthenticated tests to run
  if (!process.env.CI && process.env.PWDEBUG !== "1") {
    console.log(
      "No authentication state found. Run with --headed for initial login:",
    );
    console.log("  pnpm test:e2e:headed --project=setup");
    console.log("");
    console.log("Creating empty auth state for now...");

    // Create empty auth state so tests can run (but will be unauthenticated)
    await page.context().storageState({ path: authFile });
    return;
  }

  // Interactive mode: perform OAuth login
  console.log("Starting OAuth login flow...");

  // Click "はじめる" button to open login dialog
  await page.click('main button:has-text("はじめる")');

  // Wait for dialog to appear
  await page.waitForSelector('[role="dialog"]', { state: "visible" });

  // Click "Googleでログイン" button
  await page.click('button:has-text("Googleでログイン")');

  /**
   * Google OAuth Flow
   *
   * At this point, the browser will redirect to Google's OAuth page.
   * In interactive mode, you'll need to manually complete the login.
   */

  // Wait for redirect back to the app (after OAuth completion)
  // Long timeout for manual intervention
  try {
    await page.waitForURL(/\/(home|register)/, { timeout: 120000 });
    console.log("Authentication completed, current URL:", page.url());
  } catch {
    console.log("OAuth timeout - creating empty auth state");
  }

  // Save authentication state
  await page.context().storageState({ path: authFile });
});
