// A logged-in barber sees their schedule, day and week.
import { expect, test } from "@playwright/test";

test.use({ storageState: "e2e/.auth/barber.json" });

test("a barber opens their day and week schedule", async ({ page }) => {
  await page.goto("/barber");
  await expect(page).toHaveURL(/\/barber$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await page.goto("/barber/week");
  await expect(page).toHaveURL(/\/barber\/week/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
