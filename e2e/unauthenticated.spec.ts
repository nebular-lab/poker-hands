import { expect, test } from "@playwright/test";

test.describe("2. 未認証アクセス制御", () => {
  test.beforeEach(async ({ context }) => {
    // Clear all cookies to ensure unauthenticated state
    await context.clearCookies();
  });

  test("TC-2.1: 未認証時のホームページUI", async ({ page }) => {
    await page.goto("/home");

    // "はじめる" button should be visible (in main area)
    await expect(
      page.locator("main").getByRole("button", { name: "はじめる" }),
    ).toBeVisible();

    // User menu (user icon button) should NOT be visible
    await expect(
      page.locator('button:has([data-lucide="user"])'),
    ).not.toBeVisible();
  });

  test("TC-2.2: 未認証時の登録ページリダイレクト", async ({ page }) => {
    await page.goto("/register");

    // Should redirect to /home
    await expect(page).toHaveURL("/home");
  });

  // Note: TC-2.3 is skipped because there are no pages under (protected) layout yet
  test.skip("TC-2.3: 未認証時の保護ページリダイレクト", async ({ page }) => {
    await page.goto("/settings");

    // Should redirect to /home
    await expect(page).toHaveURL("/home");
  });

  test("TC-2.4: 未認証時の公開ユーザーページアクセス", async ({ page }) => {
    // Note: This test requires a registered user "testuser" to exist in the database
    // Skip if test user doesn't exist
    await page.goto("/u/testuser");

    // Check if we got a 404 or the user page
    const is404 = await page
      .getByText("404")
      .isVisible()
      .catch(() => false);

    if (!is404) {
      // User page should display public information
      await expect(page.getByText("@testuser")).toBeVisible();

      // Should still show login option in header
      await expect(page.locator("header")).toBeVisible();
    }
  });

  test("TC-2.5: 未認証時のAboutページ", async ({ page }) => {
    await page.goto("/about");

    // Page should be accessible
    await expect(page).toHaveURL("/about");

    // Header should be visible
    await expect(page.locator("header")).toBeVisible();
  });

  test("TC-2.6: 未認証時の利用規約ページ", async ({ page }) => {
    await page.goto("/terms");

    // Page should be accessible
    await expect(page).toHaveURL("/terms");
  });

  test("TC-2.7: 未認証時のプライバシーページ", async ({ page }) => {
    await page.goto("/privacy");

    // Page should be accessible
    await expect(page).toHaveURL("/privacy");
  });

  test("TC-2.8: 存在しないユーザーページ（404）", async ({ page }) => {
    await page.goto("/u/nonexistentuser12345");

    // Should show 404 page
    // Note: The exact 404 page content depends on implementation
    await expect(page).toHaveURL("/u/nonexistentuser12345");

    // Check for 404 indicators
    const pageContent = await page.content();
    const is404 =
      pageContent.includes("404") ||
      pageContent.includes("Not Found") ||
      pageContent.includes("見つかりません");

    expect(is404).toBe(true);
  });

  test("TC-2.9: コードなしの認証コールバック", async ({ page }) => {
    await page.goto("/auth/callback");

    // Should redirect to /?error=auth_callback_error or /home
    await expect(page).toHaveURL(/\/(home|\?error=auth_callback_error)/);
  });

  // Note: TC-2.10 is skipped because there are no pages under (protected) layout yet
  test.skip("TC-2.10: 未認証時のブックマーク保護ページアクセス", async ({
    page,
  }) => {
    // Simulate accessing a bookmarked protected page
    await page.goto("/settings");

    // Should redirect to /home
    await expect(page).toHaveURL("/home");

    // Login option should be available
    await expect(
      page.locator("main").getByRole("button", { name: "はじめる" }),
    ).toBeVisible();
  });

  test("TC-2.11: 未認証時のナビゲーション", async ({ page }) => {
    // Start at home
    await page.goto("/home");
    await expect(page).toHaveURL("/home");

    // Navigate to About via footer
    await page.click('footer a[href="/about"]');
    await expect(page).toHaveURL("/about");

    // Navigate to Terms via footer
    await page.click('footer a[href="/terms"]');
    await expect(page).toHaveURL("/terms");

    // Navigate back to home via header logo
    await page.click("header a[href='/home']");
    await expect(page).toHaveURL("/home");

    // Should still be unauthenticated (check main area button)
    await expect(
      page.locator("main").getByRole("button", { name: "はじめる" }),
    ).toBeVisible();
  });

  test("TC-2.12: 未認証時のページリロード", async ({ page }) => {
    await page.goto("/home");

    // Verify initial state (check main area button)
    await expect(
      page.locator("main").getByRole("button", { name: "はじめる" }),
    ).toBeVisible();

    // Reload page
    await page.reload();

    // Should remain unauthenticated
    await expect(
      page.locator("main").getByRole("button", { name: "はじめる" }),
    ).toBeVisible();
    await expect(
      page.locator('button:has([data-lucide="user"])'),
    ).not.toBeVisible();
  });
});
