// The test logins' emails. Resend accepts anything @resend.dev and throws it away, so the
// tests never email a real person. Shared by the tests and scripts/e2e-accounts.mjs.
export const E2E_EMAILS = {
  customer: "delivered+truth-e2e-customer@resend.dev",
  barber: "delivered+truth-e2e-barber@resend.dev",
  /** Guest bookings made by the tests; cleaned up after every run. */
  guest: "delivered+truth-e2e-guest@resend.dev",
};
