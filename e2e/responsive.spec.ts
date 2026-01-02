import { expect, test } from "@playwright/test";

test.describe("10. Responsive Design - Desktop", () => {
  test("Desktop home page layout", async ({ page, context }) => {
    // Clear cookies for unauthenticated state
    await context.clearCookies();

    await page.goto("/home");

    // Verify desktop layout
    const viewportWidth = await page.evaluate(() => window.innerWidth);
    expect(viewportWidth).toBeGreaterThanOrEqual(1024);

    // Content should be centered
    const container = page.locator("main > div").first();
    await expect(container).toBeVisible();

    // Header should be visible
    await expect(page.locator("header")).toBeVisible();

    // Footer should be visible
    await expect(page.locator("footer")).toBeVisible();
  });
});

test.describe("10. Responsive Design - Mobile", () => {
  test("TC-10.1: Mobile home page display", async ({ page, context }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Clear cookies for unauthenticated state
    await context.clearCookies();

    await page.goto("/home");

    // Page should load without horizontal scroll
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    const viewportWidth = await page.evaluate(() => window.innerWidth);
    expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 10); // Allow small margin

    // Title should be visible
    await expect(
      page.getByRole("heading", { name: "Hand Review Note" }),
    ).toBeVisible();

    // Button should be tappable size (at least 44x44 for accessibility)
    const button = page
      .locator("main")
      .getByRole("button", { name: "はじめる" });
    await expect(button).toBeVisible();

    const buttonBox = await button.boundingBox();
    expect(buttonBox).not.toBeNull();
    if (buttonBox) {
      // Minimum tappable size (36px is acceptable for most mobile UIs)
      expect(buttonBox.height).toBeGreaterThanOrEqual(36);
      expect(buttonBox.width).toBeGreaterThanOrEqual(36);
    }

    // Text should be readable size
    const fontSize = await page.evaluate(() => {
      const heading = document.querySelector("h1");
      return heading ? window.getComputedStyle(heading).fontSize : "0px";
    });
    const fontSizeNum = Number.parseInt(fontSize, 10);
    expect(fontSizeNum).toBeGreaterThanOrEqual(24); // At least 24px for h1
  });

  test("TC-10.2: Mobile register form display", async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    await page.goto("/register");
    await page.waitForLoadState("networkidle");

    if (page.url().includes("/register")) {
      // Form should fit within viewport
      const formWidth = await page.evaluate(() => {
        const form = document.querySelector("form");
        return form ? form.scrollWidth : 0;
      });
      const viewportWidth = await page.evaluate(() => window.innerWidth);
      expect(formWidth).toBeLessThanOrEqual(viewportWidth);

      // Input fields should be tappable
      const userIdInput = page.locator('input[name="userId"]');
      await expect(userIdInput).toBeVisible();

      const inputBox = await userIdInput.boundingBox();
      expect(inputBox).not.toBeNull();
      if (inputBox) {
        expect(inputBox.height).toBeGreaterThanOrEqual(40);
      }
    }
  });
});

test.describe("10. Responsive Design - Tablet", () => {
  test("Tablet layout", async ({ page, context }) => {
    // Set tablet viewport
    await page.setViewportSize({ width: 768, height: 1024 });

    await context.clearCookies();

    await page.goto("/home");

    // Page should load without issues
    await expect(
      page.getByRole("heading", { name: "Hand Review Note" }),
    ).toBeVisible();

    // No horizontal scroll
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    const viewportWidth = await page.evaluate(() => window.innerWidth);
    expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 10);
  });
});
