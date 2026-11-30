// The Paystack webhook: only Paystack can call it, and it never takes a message's word for
// a payment. It asks Paystack itself before confirming anything.
import { expect, test } from "@playwright/test";
import { getHold, holdASlot, sendWebhook, startPaying } from "./support";

test("a webhook without Paystack's signature is refused", async ({ request }) => {
  const res = await sendWebhook(
    request,
    { event: "charge.success", data: { reference: "TRUTH-FAKE" } },
    { signature: "not-a-real-signature" },
  );
  expect(res.status()).toBe(401);
});

test("a 'payment succeeded' message can't confirm a booking that wasn't paid", async ({ page, request }) => {
  const id = await holdASlot(page);
  await startPaying(page); // Paystack's checkout opens, but nobody pays.

  const { reference } = await getHold(request, id);
  const res = await sendWebhook(request, { event: "charge.success", data: { reference } });
  expect(res.status()).toBe(200);

  // The API asked Paystack, heard the payment never happened, and didn't confirm the booking.
  const hold = await getHold(request, id);
  expect(hold.screen).not.toBe("confirmed");
  expect(hold.paymentStatus).not.toBe("success");
});
