import { test, expect } from "@playwright/test";

test.describe("Core Set Measures Page", () => {
  test("should redirect an unauthenticated user to the Login Page", async ({
    page,
  }) => {
    await page.goto("/MA/2026");
    await expect(
      page.getByRole("button", { name: "Login with IDM" })
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Login with Cognito" })
    ).toBeVisible();
  });
});
