// A guest books a time and pays on Paystack's test checkout, as a real customer would.
import { expect, test } from "@playwright/test";
import { getHold, holdASlot, sendWebhook, startPaying } from "./support";

test("a guest books a time and pays with Paystack", async ({ page, request }) => {
  const id = await holdASlot(page);

  // The time is held for 10 minutes while they pay.
  await expect(page.getByRole("timer")).toBeVisible();
  expect((await getHold(request, id)).screen).toBe("pay");

  // Truth creates the payment with Paystack and sends the guest to its checkout.
  await startPaying(page);

  // Paystack's checkout shows a "verify you are human" check to cloud machines such as
  // GitHub's, so the paying itself runs only on a developer's computer. In CI the test
  // stops here, having proved Truth started a real Paystack payment.
  if (process.env.CI) {
    test.info().annotations.push({
      type: "skipped in CI",
      description: "Paystack's bot check blocks GitHub's machines; paying runs locally",
    });
    return;
  }

  // On a phone, Paystack first asks how to pay. Its test mode then lets us choose the
  // outcome; "Success" pays with a test card.
  const success = page.getByText("Success", { exact: true });
  const card = page.getByText("Pay with Card", { exact: true });
  await expect(success.or(card).first()).toBeVisible({ timeout: 30_000 });
  if (!(await success.isVisible())) await card.click();
  await success.click();
  await page.getByRole("button", { name: /^Pay NGN/ }).click();

  // Back on Truth, the payment is checked with Paystack and the booking confirmed.
  await page.waitForURL(new RegExp(`/booking/${id}`), { timeout: 60_000 });
  await expect(page.getByRole("heading", { name: /You.re booked/ })).toBeVisible({ timeout: 30_000 });
  const booked = await getHold(request, id);
  expect(booked.screen).toBe("confirmed");

  // Paystack can report the same payment more than once; repeats change nothing.
  const event = { event: "charge.success", data: { reference: booked.reference } };
  for (let i = 0; i < 2; i++) expect((await sendWebhook(request, event)).status()).toBe(200);
  expect((await getHold(request, id)).screen).toBe("confirmed");
});

test("going back from payment frees the time straight away", async ({ page, request }) => {
  const id = await holdASlot(page);
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("heading", { name: "Choose a time" })).toBeVisible();
  expect((await getHold(request, id)).screen).not.toBe("pay");
});
