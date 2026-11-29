// Helpers shared by the tests.
import { createHmac } from "node:crypto";
import { expect, type APIRequestContext, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import type { Hold } from "@api/booking";
import { E2E_EMAILS } from "./emails.mjs";

export { E2E_EMAILS };
export const API = "http://localhost:3200";

export function env(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing (server/.env locally, repository secrets in CI)`);
  return value;
}

export const logins = {
  customer: () => ({ email: E2E_EMAILS.customer, password: env("E2E_PASSWORD") }),
  barber: () => ({ email: E2E_EMAILS.barber, password: env("E2E_PASSWORD") }),
  owner: () => ({ email: env("OWNER_EMAIL"), password: env("OWNER_PASSWORD") }),
};

/** A Supabase access token for a login, to call the API directly the way the website does. */
export async function accessToken({ email, password }: { email: string; password: string }) {
  const supabase = createClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("NEXT_PUBLIC_SUPABASE_ANON_KEY"), {
    auth: { persistSession: false },
  });
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.session.access_token;
}

/**
 * Goes through the booking flow as a guest up to "Details and payment": the first service,
 * any available barber, the last free time on the first day that has one. Returns the hold's id.
 */
export async function holdASlot(page: Page) {
  await page.goto("/");
  await page.getByRole("region", { name: "Services" }).getByRole("link").first().click();
  await page.getByRole("link", { name: /Any available barber/ }).click();
  const lastTime = page.getByRole("radio").last();
  await expect(lastTime).toBeAttached();
  await lastTime.check({ force: true });
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Details and payment" })).toBeVisible();
  const id = new URL(page.url()).pathname.split("/").pop()!;
  return id;
}

/** Fills in the guest's details and presses Pay; waits for Paystack's checkout page. */
export async function startPaying(page: Page) {
  await page.getByRole("textbox", { name: "Full name" }).fill("Test Guest");
  await page.getByRole("textbox", { name: "Email address" }).fill(E2E_EMAILS.guest);
  await page.getByRole("button", { name: /^Pay / }).click();
  await page.waitForURL(/checkout\.paystack\.com/, { timeout: 30_000 });
}

export async function getHold(request: APIRequestContext, id: string): Promise<Hold> {
  const res = await request.get(`${API}/holds/${id}`);
  expect(res.ok()).toBe(true);
  return res.json();
}

/** Sends a Paystack-style webhook to the API, signed the way Paystack signs them. */
export async function sendWebhook(
  request: APIRequestContext,
  body: object,
  { signature }: { signature?: string } = {},
) {
  const raw = JSON.stringify(body);
  const signed = createHmac("sha512", env("PAYSTACK_SECRET_KEY")).update(raw).digest("hex");
  return request.post(`${API}/webhooks/paystack`, {
    data: raw,
    headers: { "Content-Type": "application/json", "x-paystack-signature": signature ?? signed },
  });
}
