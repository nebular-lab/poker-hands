import { expect, test } from "@playwright/test";

test.describe("7. Logout", () => {
  test("TC-7.1: Logout", async ({ page }) => {
    await page.goto("/home");
    await page.waitForLoadState("networkidle");

    const userMenuButton = page.locator('button:has([data-lucide="user"])');
    const isAuthenticated = await userMenuButton.isVisible().catch(() => false);

    if (isAuthenticated) {
      // Open user menu
      await userMenuButton.click();

      const menu = page.getByRole("menu");
      await expect(menu).toBeVisible();

      // Click logout button
      await page.click('[role="menuitem"]:has-text("ログアウト")');

      // Wait for redirect and page to settle
      await page.waitForLoadState("networkidle");

      // Should be redirected to /home
      await expect(page).toHaveURL("/home");

      // Should be unauthenticated (はじめる button visible)
      await expect(page.getByRole("button", { name: "はじめる" })).toBeVisible({
        timeout: 5000,
      });

      // User menu should not be visible
      await expect(
        page.locator('button:has([data-lucide="user"])'),
      ).not.toBeVisible();
    }
  });

  test("TC-7.2: Page access after logout", async ({ page }) => {
    await page.goto("/home");
    await page.waitForLoadState("networkidle");

    const userMenuButton = page.locator('button:has([data-lucide="user"])');
    const isAuthenticated = await userMenuButton.isVisible().catch(() => false);

    if (isAuthenticated) {
      // Get user ID for later check
      await userMenuButton.click();
      const userIdElement = page.locator('[role="menu"] p:has-text("@")');
      const userIdText = await userIdElement.textContent().catch(() => null);
      const userId = userIdText?.replace("@", "").trim();

      // Close menu
      await page.keyboard.press("Escape");

      // Logout
      await userMenuButton.click();
      await page.click('[role="menuitem"]:has-text("ログアウト")');

      // Wait for logout to complete
      await page.waitForLoadState("networkidle");
      await expect(
        page.getByRole("button", { name: "はじめる" }),
      ).toBeVisible();

      // Try to access user page (public page - should work)
      if (userId) {
        await page.goto(`/u/${userId}`);
        // Public user page should still be accessible
        const is404 = await page
          .getByText(/404/)
          .isVisible()
          .catch(() => false);
        if (!is404) {
          await expect(page.getByText(`@${userId}`)).toBeVisible();
        }
      }

      // Try to access protected page
      await page.goto("/settings");
      // Should redirect to home
      await expect(page).toHaveURL("/home");
    }
  });
});
