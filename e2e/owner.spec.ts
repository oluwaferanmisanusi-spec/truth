// The owner's dashboard (desktop): Bookings with its status filter, and Stats.
import { expect, test } from "@playwright/test";

test.use({ storageState: "e2e/.auth/owner.json" });

test("the owner filters bookings by status and opens Stats", async ({ page }) => {
  await page.goto("/owner/bookings");
  await expect(page.getByRole("heading", { name: "Bookings", level: 1 })).toBeVisible();

  await page.getByLabel("Status").selectOption({ label: "Booked" });
  await expect(page).toHaveURL(/status=/);

  await page.getByRole("link", { name: "Stats" }).click();
  await expect(page.getByRole("heading", { name: "Stats", level: 1 })).toBeVisible();
});
