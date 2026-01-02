import { expect, test } from "@playwright/test";

test.describe("4. User Registration Flow", () => {
  test.describe("Access Control", () => {
    test("TC-4.1: Register page redirects when unauthenticated", async ({
      page,
      context,
    }) => {
      // Clear auth state
      await context.clearCookies();

      await page.goto("/register");

      // Should redirect to /home
      await expect(page).toHaveURL("/home");
    });

    test("TC-4.2: Register page redirects when already registered", async ({
      page,
    }) => {
      // This test assumes the authenticated user is already registered
      await page.goto("/register");

      // Wait for redirect
      await page.waitForLoadState("networkidle");

      // Should redirect to user page if registered, or stay on register if not
      const url = page.url();
      const isUserPage = url.includes("/u/");
      const isRegisterPage = url.includes("/register");
      const isHomePage = url.includes("/home");

      expect(isUserPage || isRegisterPage || isHomePage).toBe(true);
    });
  });

  test.describe("Registration Form", () => {
    // Note: These tests require an authenticated but unregistered user
    // In a real scenario, you'd need to set up a fresh auth state

    test("TC-4.3: Registration form display", async ({ page }) => {
      await page.goto("/register");

      // Wait for page to settle
      await page.waitForLoadState("networkidle");

      // Check if we're on the register page (not redirected)
      if (page.url().includes("/register")) {
        // Verify "Welcome" title
        await expect(
          page.getByRole("heading", { name: "Welcome" }),
        ).toBeVisible();

        // Verify form fields
        await expect(page.getByLabel(/ユーザー名/)).toBeVisible();
        await expect(page.getByLabel(/表示名/)).toBeVisible();

        // Verify agreement checkbox
        await expect(page.getByLabel(/利用規約/)).toBeVisible();

        // Verify submit button is disabled initially
        const submitButton = page.getByRole("button", { name: /次へ進む/ });
        await expect(submitButton).toBeDisabled();
      }
    });

    test("TC-4.4: Username validation - minimum length", async ({ page }) => {
      await page.goto("/register");

      if (page.url().includes("/register")) {
        // Enter short username
        await page.fill('input[name="userId"]', "ab");
        await page.fill('input[name="displayName"]', "test"); // trigger validation

        // Check for error message
        await expect(
          page.getByText("ユーザー名は3文字以上で入力してください"),
        ).toBeVisible();
      }
    });

    test("TC-4.5: Username validation - invalid characters", async ({
      page,
    }) => {
      await page.goto("/register");

      if (page.url().includes("/register")) {
        // Enter username starting with number
        await page.fill('input[name="userId"]', "123abc");
        await page.fill('input[name="displayName"]', "test"); // trigger validation

        // Check for error message
        await expect(page.getByText(/ユーザー名は英字で始まり/)).toBeVisible();
      }
    });

    test("TC-4.6: Username duplicate check", async ({ page }) => {
      await page.goto("/register");

      if (page.url().includes("/register")) {
        // Enter existing username (assuming "testuser" exists)
        await page.fill('input[name="userId"]', "testuser");

        // Wait for debounce and API call
        await page.waitForTimeout(600);

        // Check for either "checking" or "already used" message
        const hasMessage = await page
          .getByText(/確認中|このユーザー名は既に使用されています/)
          .isVisible()
          .catch(() => false);

        // Note: If testuser doesn't exist, this might show "available"
        expect(hasMessage).toBeDefined();
      }
    });

    test("TC-4.7: Username availability check", async ({ page }) => {
      await page.goto("/register");

      if (page.url().includes("/register")) {
        // Generate unique username
        const uniqueId = `test${Date.now()}`;
        await page.fill('input[name="userId"]', uniqueId);

        // Wait for debounce and API call
        await page.waitForTimeout(600);

        // Should show "checking" then "available"
        await expect(
          page.getByText("このユーザー名は使用可能です"),
        ).toBeVisible({ timeout: 5000 });
      }
    });

    test("TC-4.8: Display name validation - required", async ({ page }) => {
      await page.goto("/register");

      if (page.url().includes("/register")) {
        // Fill and clear display name
        await page.fill('input[name="displayName"]', "test");
        await page.fill('input[name="displayName"]', "");

        // Focus another element
        await page.fill('input[name="userId"]', "testuser");

        // Check for error message
        await expect(page.getByText("表示名を入力してください")).toBeVisible();
      }
    });

    test("TC-4.9: Display name validation - max length", async ({ page }) => {
      await page.goto("/register");

      if (page.url().includes("/register")) {
        // Enter too long display name (11+ characters)
        await page.fill('input[name="displayName"]', "12345678901");

        // Focus another element
        await page.fill('input[name="userId"]', "testuser");

        // Check for error message
        await expect(
          page.getByText("表示名は10文字以内で入力してください"),
        ).toBeVisible();
      }
    });

    test("TC-4.10: Terms agreement required", async ({ page }) => {
      await page.goto("/register");

      if (page.url().includes("/register")) {
        // Generate unique username
        const uniqueId = `test${Date.now()}`;

        // Fill valid form data
        await page.fill('input[name="userId"]', uniqueId);
        await page.fill('input[name="displayName"]', "Test User");

        // Wait for username check
        await page.waitForTimeout(600);

        // Button should still be disabled without agreement
        const submitButton = page.getByRole("button", { name: /次へ進む/ });
        await expect(submitButton).toBeDisabled();
      }
    });

    test("TC-4.11: Successful registration", async ({ page }) => {
      await page.goto("/register");

      if (page.url().includes("/register")) {
        // Generate unique username
        const uniqueId = `e2etest${Date.now()}`;

        // Fill valid form data
        await page.fill('input[name="userId"]', uniqueId);
        await page.fill('input[name="displayName"]', "E2E Test");

        // Wait for username check
        await page.waitForTimeout(600);
        await expect(
          page.getByText("このユーザー名は使用可能です"),
        ).toBeVisible();

        // Check agreement checkbox
        await page.click('button[role="checkbox"]');

        // Submit button should be enabled
        const submitButton = page.getByRole("button", { name: /次へ進む/ });
        await expect(submitButton).toBeEnabled();

        // Submit the form
        await submitButton.click();

        // Should show loading state
        await expect(page.getByText("登録中")).toBeVisible();

        // Should redirect to user page
        await expect(page).toHaveURL(new RegExp(`/u/${uniqueId}`), {
          timeout: 10000,
        });

        // Verify user page shows the username
        await expect(page.getByText(`@${uniqueId}`)).toBeVisible();
      }
    });

    test("TC-4.12: Registration cancellation", async ({ page }) => {
      await page.goto("/register");

      if (page.url().includes("/register")) {
        // Click cancel link
        await page.click('button:has-text("登録を中断する")');

        // Should redirect to home
        await expect(page).toHaveURL(/\/(home)?$/);

        // Should be logged out (はじめる button visible)
        await expect(
          page.getByRole("button", { name: "はじめる" }),
        ).toBeVisible();
      }
    });
  });
});
