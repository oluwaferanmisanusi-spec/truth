// A logged-in customer sees their bookings.
import { expect, test } from "@playwright/test";

test.use({ storageState: "e2e/.auth/customer.json" });

test("a customer opens My bookings", async ({ page }) => {
  await page.goto("/bookings");
  await expect(page.getByRole("heading", { name: "My bookings" })).toBeVisible();
  await expect(page).toHaveURL(/\/bookings$/);
});
