import { expect, test } from "@playwright/test";

test.describe("1. Static Pages (Unauthenticated)", () => {
  test.beforeEach(async ({ context }) => {
    // Clear all cookies to ensure unauthenticated state
    await context.clearCookies();
  });

  test("TC-1.1: Home page display", async ({ page }) => {
    await page.goto("/home");

    // Verify title is displayed
    await expect(
      page.getByRole("heading", { name: "Hand Review Note" }),
    ).toBeVisible();

    // Verify description is displayed
    await expect(
      page.getByText("NLHEのハンドレビューを投稿・共有できるサイト"),
    ).toBeVisible();

    // Verify "はじめる" button is displayed (in main area)
    await expect(
      page.locator("main").getByRole("button", { name: "はじめる" }),
    ).toBeVisible();

    // Verify header and footer are displayed
    await expect(page.locator("header")).toBeVisible();
    await expect(page.locator("footer")).toBeVisible();
  });

  test("TC-1.2: Root path redirect", async ({ page }) => {
    await page.goto("/");

    // Should redirect to /home
    await expect(page).toHaveURL("/home");
  });

  test("TC-1.3: About page display", async ({ page }) => {
    await page.goto("/about");

    // Page should load without errors
    await expect(page).toHaveURL("/about");

    // Header and footer should be visible
    await expect(page.locator("header")).toBeVisible();
    await expect(page.locator("footer")).toBeVisible();
  });

  test("TC-1.4: Terms page display", async ({ page }) => {
    await page.goto("/terms");

    // Page should load without errors
    await expect(page).toHaveURL("/terms");

    // Header and footer should be visible
    await expect(page.locator("header")).toBeVisible();
    await expect(page.locator("footer")).toBeVisible();
  });

  test("TC-1.5: Privacy policy page display", async ({ page }) => {
    await page.goto("/privacy");

    // Page should load without errors
    await expect(page).toHaveURL("/privacy");

    // Header and footer should be visible
    await expect(page.locator("header")).toBeVisible();
    await expect(page.locator("footer")).toBeVisible();
  });
});
