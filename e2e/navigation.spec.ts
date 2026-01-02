import { expect, test } from "@playwright/test";

test.describe("9. Navigation", () => {
  test("TC-9.1: Header navigation - logo click", async ({ page }) => {
    // Start at about page
    await page.goto("/about");
    await expect(page).toHaveURL("/about");

    // Click header logo
    await page.click("header a[href='/home']");

    // Should navigate to home
    await expect(page).toHaveURL("/home");
  });

  test("TC-9.2: Footer links", async ({ page }) => {
    await page.goto("/home");

    // Click About link
    await page.click('footer a[href="/about"]');
    await expect(page).toHaveURL("/about");

    // Click Terms link
    await page.click('footer a[href="/terms"]');
    await expect(page).toHaveURL("/terms");

    // Click Privacy link
    await page.click('footer a[href="/privacy"]');
    await expect(page).toHaveURL("/privacy");
  });

  test("TC-9.3: Register form - terms link", async ({ page }) => {
    await page.goto("/register");
    await page.waitForLoadState("networkidle");

    if (page.url().includes("/register")) {
      // Click terms link (should open in new tab)
      const [newPage] = await Promise.all([
        page.context().waitForEvent("page"),
        page.click('a[href="/terms"][target="_blank"]'),
      ]);

      // New page should be terms page
      await expect(newPage).toHaveURL("/terms");
      await newPage.close();
    }
  });

  test("TC-9.4: Register form - privacy link", async ({ page }) => {
    await page.goto("/register");
    await page.waitForLoadState("networkidle");

    if (page.url().includes("/register")) {
      // Click privacy link (should open in new tab)
      const [newPage] = await Promise.all([
        page.context().waitForEvent("page"),
        page.click('a[href="/privacy"][target="_blank"]'),
      ]);

      // New page should be privacy page
      await expect(newPage).toHaveURL("/privacy");
      await newPage.close();
    }
  });
});

test.describe("9. Navigation (Unauthenticated)", () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
  });

  test("Footer navigation while unauthenticated", async ({ page }) => {
    await page.goto("/home");

    // Navigate through footer links
    await page.click('footer a[href="/about"]');
    await expect(page).toHaveURL("/about");

    // Should still have はじめる button (unauthenticated) - check header
    await expect(
      page.locator("header").getByRole("button", { name: "はじめる" }),
    ).toBeVisible();

    // Navigate to terms
    await page.click('footer a[href="/terms"]');
    await expect(page).toHaveURL("/terms");

    // Navigate back to home via header
    await page.click("header a[href='/home']");
    await expect(page).toHaveURL("/home");

    // Should still be unauthenticated - check main area
    await expect(
      page.locator("main").getByRole("button", { name: "はじめる" }),
    ).toBeVisible();
  });
});
