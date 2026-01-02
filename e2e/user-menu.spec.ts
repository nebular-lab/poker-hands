import { expect, test } from "@playwright/test";

test.describe("6. User Menu", () => {
  test("TC-6.1: User menu display (registered user)", async ({ page }) => {
    await page.goto("/home");
    await page.waitForLoadState("networkidle");

    const userMenuButton = page.locator('button:has([data-lucide="user"])');
    const isAuthenticated = await userMenuButton.isVisible().catch(() => false);

    if (isAuthenticated) {
      // Click user menu button
      await userMenuButton.click();

      // Wait for menu to appear
      const menu = page.getByRole("menu");
      await expect(menu).toBeVisible();

      // Check for display name (should be present)
      const hasDisplayName = await menu
        .locator("p.font-medium")
        .isVisible()
        .catch(() => false);
      expect(hasDisplayName).toBe(true);

      // Check for user ID if registered
      const userIdElement = menu.locator('p:has-text("@")');
      const hasUserId = await userIdElement.isVisible().catch(() => false);

      if (hasUserId) {
        // Registered user - should have "ハンドレビューの管理" link
        await expect(menu.getByText("ハンドレビューの管理")).toBeVisible();
      }

      // Should have "設定" link
      await expect(menu.getByText("設定")).toBeVisible();

      // Should have "ログアウト" button
      await expect(menu.getByText("ログアウト")).toBeVisible();
    }
  });

  test("TC-6.2: User menu (unregistered user)", async ({ page }) => {
    // Note: This test requires an authenticated but unregistered user
    // which is difficult to test without a fresh OAuth flow
    await page.goto("/register");
    await page.waitForLoadState("networkidle");

    // If on register page, user is authenticated but unregistered
    if (page.url().includes("/register")) {
      // Check if there's a user menu in header
      const userMenuButton = page.locator(
        'header button:has([data-lucide="user"])',
      );
      const hasUserMenu = await userMenuButton.isVisible().catch(() => false);

      if (hasUserMenu) {
        await userMenuButton.click();

        const menu = page.getByRole("menu");
        await expect(menu).toBeVisible();

        // Should NOT have "ハンドレビューの管理" link (unregistered)
        const hasHandReviewLink = await menu
          .getByText("ハンドレビューの管理")
          .isVisible()
          .catch(() => false);
        expect(hasHandReviewLink).toBe(false);

        // Should have "設定" and "ログアウト"
        await expect(menu.getByText("設定")).toBeVisible();
        await expect(menu.getByText("ログアウト")).toBeVisible();
      }
    }
  });

  test("TC-6.3: Navigate to hand review management", async ({ page }) => {
    await page.goto("/home");
    await page.waitForLoadState("networkidle");

    const userMenuButton = page.locator('button:has([data-lucide="user"])');
    const isAuthenticated = await userMenuButton.isVisible().catch(() => false);

    if (isAuthenticated) {
      // Open user menu
      await userMenuButton.click();

      const menu = page.getByRole("menu");
      await expect(menu).toBeVisible();

      // Check for user ID
      const userIdElement = menu.locator('p:has-text("@")');
      const userIdText = await userIdElement.textContent().catch(() => null);

      if (userIdText) {
        const userId = userIdText.replace("@", "").trim();

        // Click "ハンドレビューの管理" link
        await page.click('a:has-text("ハンドレビューの管理")');

        // Should navigate to user page
        await expect(page).toHaveURL(`/u/${userId}`);
      }
    }
  });
});
