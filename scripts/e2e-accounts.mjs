// Creates (or resets) the logins the Playwright tests use: one customer and one barber.
// Run with: npm run e2e:accounts   (reads server/.env; needs E2E_PASSWORD there)
//
// The emails are Resend's test inbox (anything @resend.dev is accepted and thrown away), so
// tests never email a real person. The test barber isn't linked to any service, so customers
// are never offered them in the booking flow.
import { createClient } from "@supabase/supabase-js";
import { E2E_EMAILS } from "../e2e/emails.mjs";

const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: serviceKey, E2E_PASSWORD: password } = process.env;
if (!url || !serviceKey || !password) {
  console.error("Missing SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY or E2E_PASSWORD in server/.env");
  process.exit(1);
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
const { data: list, error: listError } = await admin.auth.admin.listUsers({ perPage: 1000 });
if (listError) throw listError;

async function upsertLogin(email, fullName, role) {
  let user = list.users.find((u) => u.email?.toLowerCase() === email);
  if (user) {
    const { error } = await admin.auth.admin.updateUserById(user.id, { password, email_confirm: true });
    if (error) throw error;
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (error) throw error;
    user = data.user;
  }
  const { error } = await admin.from("profiles").update({ role, full_name: fullName }).eq("id", user.id);
  if (error) throw error;
  return user.id;
}

await upsertLogin(E2E_EMAILS.customer, "Test Customer", "customer");

const barberProfile = await upsertLogin(E2E_EMAILS.barber, "Test Barber", "barber");
const { error: barberError } = await admin
  .from("barbers")
  .upsert(
    { email: E2E_EMAILS.barber, full_name: "Test Barber", status: "active", profile_id: barberProfile },
    { onConflict: "email" },
  );
if (barberError) throw barberError;

console.log(`Test logins ready: ${E2E_EMAILS.customer} (customer), ${E2E_EMAILS.barber} (barber).`);
