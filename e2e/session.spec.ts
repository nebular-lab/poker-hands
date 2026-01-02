import { expect, test } from "@playwright/test";

test.describe("8. Session Management", () => {
  test("TC-8.1: Session persistence", async ({ page, context }) => {
    await page.goto("/home");
    await page.waitForLoadState("networkidle");

    const userMenuButton = page.locator('button:has([data-lucide="user"])');
    const isAuthenticated = await userMenuButton.isVisible().catch(() => false);

    if (isAuthenticated) {
      // Close the page
      await page.close();

      // Create a new page in the same context (simulates reopening browser)
      const newPage = await context.newPage();
      await newPage.goto("/home");
      await newPage.waitForLoadState("networkidle");

      // Should still be authenticated
      await expect(
        newPage.locator('button:has([data-lucide="user"])'),
      ).toBeVisible();

      await newPage.close();
    }
  });

  test("TC-8.2: Multi-tab session sync", async ({ page, context }) => {
    // Open first tab
    await page.goto("/home");
    await page.waitForLoadState("networkidle");

    const userMenuButton = page.locator('button:has([data-lucide="user"])');
    const isAuthenticated = await userMenuButton.isVisible().catch(() => false);

    if (isAuthenticated) {
      // Open second tab
      const page2 = await context.newPage();
      await page2.goto("/home");
      await page2.waitForLoadState("networkidle");

      // Both should be authenticated
      await expect(
        page2.locator('button:has([data-lucide="user"])'),
      ).toBeVisible();

      // Logout from tab 2
      await page2.click('button:has([data-lucide="user"])');
      await page2.click('[role="menuitem"]:has-text("ログアウト")');
      await page2.waitForLoadState("networkidle");

      // Tab 2 should be logged out
      await expect(
        page2.getByRole("button", { name: "はじめる" }),
      ).toBeVisible();

      // Reload tab 1
      await page.reload();
      await page.waitForLoadState("networkidle");

      // Tab 1 should also be logged out
      await expect(
        page.getByRole("button", { name: "はじめる" }),
      ).toBeVisible();

      await page2.close();
    }
  });
});
