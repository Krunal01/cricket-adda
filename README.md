# Cricket Adda – booking website

Next.js 14 + Supabase + Razorpay. Mobile-first website, installable on Android and iPhone (Add to Home Screen).

## What is included
Customer: sport, date, duration (1-5 hrs), live availability, price with the long-session discount, Razorpay payment, one-time booking code page, request a daytime/other time (pay only after approval), event request, request status page, brand theme and footer.
Admin (`/admin`): login (owner or staff); Overview with code check and "Confirm, ready to play" (one-time, atomic); Schedule (block/open hours, cancel with optional refund, offline cash/UPI bookings); Requests (approve or reject time requests with a payment link; accept or decline events, then finalize Online with an amount or Cash; create events); Revenue (owner only: monthly total, sport, online/offline, events, discounts, daily chart, bookings); Settings (owner only: prices, discount, hours, holds, closed dates).
Messages: WhatsApp templates with SMS fallback for every step (see docs/whatsapp-templates.md). Every send is logged.
Database: double booking is blocked by the database itself.

## Still to add later
Customer "my bookings" lookup with OTP, a reminder message before the booking, rate limiting/CAPTCHA, refunds for paid events (do these from the Razorpay dashboard for now), CSV export.

## Setup
1. **Supabase**: create a project. SQL editor → run `supabase/schema.sql`.
2. Supabase → Authentication → add a user (email + password) for the owner. Copy its id and run:
   `insert into admin_users(id,name,role) values ('<user id>','Owner','owner');`
   For staff use role `staff` (they cannot see revenue or refund).
3. **Razorpay**: use TEST mode first. Copy key id and secret. Dashboard → Webhooks → add `https://YOUR-DOMAIN/api/razorpay/webhook`, events **payment.captured** and **payment_link.paid**, set a secret. Make sure payment auto-capture is ON.
4. Copy `.env.example` to `.env.local` and fill all values (service role key and Razorpay secrets are server-only; never expose them).
5. `npm install` then `npm run dev`. Test a booking with Razorpay test UPI/card. For the webhook locally use a tunnel (for example ngrok).
6. Deploy on Vercel, add the same environment variables, set the custom domain, switch Razorpay to live keys.
7. Messages: create the templates in docs/whatsapp-templates.md in WhatsApp Business, then fill WHATSAPP_TOKEN and WHATSAPP_PHONE_ID. Until then messages are skipped and the customer still sees everything on screen. For SMS in India, MSG91 needs DLT registration.
8. Work through docs/TEST_CHECKLIST.md.
9. Generate a new QR code for the live domain and update the printed poster.

## Rules worth knowing
- Prices and rules live in the `settings` table (day 800, night 1000, 10% off from 2 hours, hold 10 minutes, 7 days ahead, hours 18–25 where 25 = 1 AM). Day = before 6 PM, night = 6 PM and after, and midnight to 6 AM. Confirm this with the owner.
- The server recalculates every price. A booking is confirmed ONLY by the Razorpay webhook. If a payment arrives after the hold expired and the slot was taken, it is refunded automatically.
- Blocks and events are rows in `bookings` (kind = block/event), so one database rule prevents any overlap.
- Everything uses Indian time. Hours after midnight belong to the previous day's business date.
- Not yet tested against live Supabase, Razorpay or WhatsApp accounts. Only syntax-checked. Use docs/TEST_CHECKLIST.md.
- Events and approved requests are held (default 48 hours / 2 hours) until the payment link is paid, then confirmed by the webhook.
