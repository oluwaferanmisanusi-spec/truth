// Role-based access: each role reaches only its own area, on the website and on the API.
// The website's checks decide what to show; the API's checks are what keep the data safe,
// so both are tested.
import { expect, test } from "@playwright/test";
import { accessToken, API, logins } from "./support";

test.describe("logged out", () => {
  test("the owner dashboard sends visitors to log in", async ({ page }) => {
    await page.goto("/owner/bookings");
    await expect(page).toHaveURL(/\/owner\/login/);
  });

  test("the API refuses owner data without a login", async ({ request }) => {
    expect((await request.get(`${API}/owner/bookings`)).status()).toBe(401);
  });
});

test.describe("customer", () => {
  test.use({ storageState: "e2e/.auth/customer.json" });

  test("can't open the owner dashboard or the barber schedule", async ({ page }) => {
    await page.goto("/owner/bookings");
    await expect(page).toHaveURL(/\/owner\/login/);
    await page.goto("/barber");
    await expect(page).toHaveURL("/");
  });

  test("the API refuses them owner and barber data", async ({ request }) => {
    const headers = { Authorization: `Bearer ${await accessToken(logins.customer())}` };
    expect((await request.get(`${API}/owner/bookings`, { headers })).status()).toBe(403);
    expect((await request.get(`${API}/barber/day`, { headers })).status()).toBe(403);
  });
});

test.describe("barber", () => {
  test.use({ storageState: "e2e/.auth/barber.json" });

  test("can't open the owner dashboard or My bookings", async ({ page }) => {
    await page.goto("/owner/bookings");
    await expect(page).toHaveURL(/\/owner\/login/);
    await page.goto("/bookings");
    await expect(page).toHaveURL(/\/barber$/);
  });

  test("the API refuses them owner data", async ({ request }) => {
    const headers = { Authorization: `Bearer ${await accessToken(logins.barber())}` };
    expect((await request.get(`${API}/owner/bookings`, { headers })).status()).toBe(403);
  });
});
