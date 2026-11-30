// After every run: delete the guest bookings the tests made (and their payments and refunds),
// so the staging site's calendar and the owner's Bookings don't fill up with test data.
import { createClient } from "@supabase/supabase-js";
import { E2E_EMAILS } from "./emails.mjs";

export default async function teardown() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return;
  const db = createClient(url, key, { auth: { persistSession: false } });

  const { data: bookings, error } = await db.from("bookings").select("id").eq("customer_email", E2E_EMAILS.guest);
  if (error) throw error;
  const bookingIds = bookings.map((b) => b.id);
  if (!bookingIds.length) return;

  const { data: payments } = await db.from("payments").select("id").in("booking_id", bookingIds);
  const paymentIds = (payments ?? []).map((p) => p.id);
  if (paymentIds.length) {
    await must(db.from("refunds").delete().in("payment_id", paymentIds));
    await must(db.from("payments").delete().in("id", paymentIds));
  }
  await must(db.from("bookings").delete().in("id", bookingIds));
  console.log(`Removed ${bookingIds.length} test booking(s).`);
}

async function must(query: PromiseLike<{ error: unknown }>) {
  const { error } = await query;
  if (error) throw error;
}
