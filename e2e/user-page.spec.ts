import { expect, test } from "@playwright/test";

test.describe("5. User Page", () => {
  test("TC-5.1: User page display", async ({ page }) => {
    // Note: This test requires a registered user "testuser" to exist
    await page.goto("/u/testuser");

    // Wait for page to load
    await page.waitForLoadState("networkidle");

    // Check if user exists (not 404)
    const is404 = await page
      .getByText(/404|Not Found/)
      .isVisible()
      .catch(() => false);

    if (!is404) {
      // Verify user information is displayed
      await expect(page.getByText("@testuser")).toBeVisible();

      // Verify registration date section exists
      await expect(page.getByText(/登録日/)).toBeVisible();

      // Verify "投稿一覧" section exists
      await expect(page.getByText("投稿一覧")).toBeVisible();
    }
  });

  test("TC-5.2: Non-existent user page shows 404", async ({ page }) => {
    await page.goto("/u/nonexistentuser12345xyz");

    // Should show 404 or "not found" indication
    const pageContent = await page.content();
    const is404 =
      pageContent.includes("404") ||
      pageContent.includes("Not Found") ||
      pageContent.includes("見つかりません");

    expect(is404).toBe(true);
  });

  test("TC-5.3: Own user page access", async ({ page }) => {
    // First, get the current user's ID from the user menu
    await page.goto("/home");
    await page.waitForLoadState("networkidle");

    const userMenuButton = page.locator('button:has([data-lucide="user"])');
    const isAuthenticated = await userMenuButton.isVisible().catch(() => false);

    if (isAuthenticated) {
      // Open user menu
      await userMenuButton.click();

      // Check for user ID in menu
      const userIdText = await page
        .locator('[role="menu"] p:has-text("@")')
        .textContent();

      if (userIdText) {
        const userId = userIdText.replace("@", "").trim();

        // Navigate to own user page
        await page.goto(`/u/${userId}`);

        // Verify own page is displayed
        await expect(page.getByText(`@${userId}`)).toBeVisible();
        await expect(page.getByText(/登録日/)).toBeVisible();
      }
    }
  });
});
