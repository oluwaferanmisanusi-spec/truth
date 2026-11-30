# Truth: barbershop booking platform

[![End-to-end tests](https://github.com/oluwaferanmisanusi-spec/truth/actions/workflows/e2e.yml/badge.svg?branch=main)](https://github.com/oluwaferanmisanusi-spec/truth/actions/workflows/e2e.yml)
[![Checks](https://github.com/oluwaferanmisanusi-spec/truth/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/oluwaferanmisanusi-spec/truth/actions/workflows/checks.yml)

Customers book and pay for a haircut online; barbers see their schedule; the owner and managers run the shop from a dashboard.

**Live demo (test payments):** [truth-delta-eight.vercel.app](https://truth-delta-eight.vercel.app) · **Demo video:** [oluwaferanmi-sanusi.netlify.app/demo.html](https://oluwaferanmi-sanusi.netlify.app/demo.html)

Payments run in Paystack's test mode, so no real money moves. All shop data is dummy data. On the free email plan, emails are only sent to the developer's inbox, so you won't receive a booking confirmation.

## What it does

| Who | What they can do |
|---|---|
| **Customers** (phone first) | Choose a service, barber and time; pay upfront with Paystack; cancel or reschedule; book as a guest or with an account |
| **Barbers** (phone first) | See their day and week, record completed or no-show, block time off |
| **Owner and managers** (desktop) | Manage bookings, services, barbers, opening hours and holidays; see revenue and no-show stats; invite managers (owner only) |

## What I did

- Turned a 102-screen Figma design into a responsive website, with phone screens for customers and barbers and desktop screens for the owner.
- Turned the shop's rules (refunds, no-shows, holidays, time off) into checks in the database and the API.
- Connected Paystack so payments still add up when they arrive late, refunds fail, or two people choose the same time.
- Set up staging and live environments, automated tests and scheduled jobs, all on free plans.

## How the hard parts work

- **No double bookings.** Availability (opening hours, holidays, barber leave, time zones) is worked out in PostgreSQL, and database triggers reject a booking that overlaps another or lands in a barber's blocked time, even if two customers choose the same slot at the same moment.
- **Payments that add up.** A time is held for 10 minutes while the customer pays. The API never trusts a browser redirect or a webhook's word for a payment: it asks Paystack itself. A payment that arrives after the hold ran out is confirmed only if the time is still free, otherwise refunded automatically. Refunds that fail are retried on a schedule, then flagged to the owner.
- **Each role sees only its own area.** Every API route is locked by default; owner, manager and barber routes check the role on every request, and the website checks again before showing a page. Sessions end everywhere after a password reset.
- **Limits on abuse.** Log-ins, sign-ups and slot holds are rate-limited per visitor, counted in the database.

## Tech

- **Website:** Next.js 16 (App Router), React, TypeScript, Tailwind CSS. Built from a Figma design system.
- **API:** NestJS (TypeScript), Zod validation, role-based guards. All database writes, payments and emails go through it.
- **Data and auth:** Supabase (PostgreSQL, authentication).
- **Services:** Paystack (payments and webhooks), Resend (email).
- **Delivery:** GitHub Actions (checks, end-to-end tests, hourly scheduled jobs), Vercel (separate staging and production).

## Tests

**End-to-end** ([`e2e/`](e2e)): Playwright drives a real browser against the website, the API and a staging database on every push to `staging` and `main`.

- A guest books a time and is sent to Paystack's checkout; going back frees the time at once. Run locally, the test also pays with a test card and checks the booking is confirmed (Paystack's bot check blocks GitHub's machines, so CI stops at the checkout).
- A webhook without Paystack's signature is refused, and a signed "payment succeeded" message can't confirm a booking that was never paid.
- Customers and barbers are turned away from the owner dashboard, on the website and when calling the API directly.
- Each role's main screens: My bookings, the barber's day and week, the owner's bookings filter and stats.

Test bookings are deleted after every run.

**Unit** (`server/src/**/*.spec.ts`): Vitest, for access checks, rate limits and emails.

**Checks** on every push: lint, type checks, unit tests, builds and a secret scan.

## Running it locally

You need Node 24 and a Supabase project. Copy `.env.local.example` to `.env.local` and `server/.env.example` to `server/.env`, and fill them in.

```bash
npm install && npm --prefix server install
npm run dev:api      # API on http://localhost:3200
npm run dev          # website on http://localhost:3100

npm run e2e:accounts # once: create the test logins
npm run e2e          # end-to-end tests (starts both servers if needed)
```

## About me

I'm Oluwaferanmi Sanusi, a developer based in Nigeria. If you'd like to go through how any part of this works, I'm happy to talk: [oluwaferanmi-sanusi.netlify.app](https://oluwaferanmi-sanusi.netlify.app).
