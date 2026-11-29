// Logs each role in through the real log-in pages and saves the session for the tests.
// A saved session that still works is reused, so running the tests again and again doesn't
// trip Truth's own limit on log-in attempts (10 per 15 minutes from one address).
import { existsSync } from "node:fs";
import { expect, test as setup, type Page } from "@playwright/test";
import { logins } from "./support";

const roles = [
  { role: "customer", loginPage: "/login", home: "/bookings", lands: /\/bookings$/ },
  { role: "barber", loginPage: "/login", home: "/barber", lands: /\/barber$/ },
  { role: "owner", loginPage: "/owner/login", home: "/owner/bookings", lands: /\/owner\/bookings/ },
] as const;

for (const { role, loginPage, home, lands } of roles) {
  const file = `e2e/.auth/${role}.json`;

  setup(`log in as the ${role}`, async ({ browser }) => {
    if (existsSync(file)) {
      const saved = await browser.newContext({ storageState: file });
      const page = await saved.newPage();
      await page.goto(home);
      const stillLoggedIn = lands.test(new URL(page.url()).pathname);
      await saved.close();
      if (stillLoggedIn) return;
    }

    const context = await browser.newContext();
    const page = await context.newPage();
    await logIn(page, loginPage, logins[role]());
    await expect(page).toHaveURL(lands);
    await context.storageState({ path: file });
    await context.close();
  });
}

async function logIn(page: Page, loginPage: string, { email, password }: { email: string; password: string }) {
  await page.goto(loginPage);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}
