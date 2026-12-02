# Test checklist (use Razorpay TEST mode)

Booking and payment
- [ ] Book a slot, pay with a test UPI/card. The code page changes from "Confirming" to the code within seconds.
- [ ] Two phones try to book the same slot. Only one gets it, the other sees "slot was just taken".
- [ ] Open checkout, then close it. Slot stays held about 10 minutes, then frees up. Booking page shows not active.
- [ ] Pay after the hold has expired while someone else booked the slot. Payment is refunded automatically.
- [ ] Webhook with a wrong signature returns 400. Same webhook sent twice does not create two payments.
- [ ] Price check: 1 hr 6 PM = ₹1,000. 5 hrs from 6 PM = ₹4,500. A daytime request 8 AM, 2 hrs = ₹1,440.

Admin
- [ ] Staff login cannot open Revenue or Settings. Owner can.
- [ ] Code check: Find shows details, Confirm works once, second try says already used. Another date shows a warning.
- [ ] Block and open an hour. Cancel a booking, with and without refund. Offline cash and UPI bookings appear in revenue.
- [ ] Offline booking on a taken slot is refused.

Requests and events
- [ ] Daytime request: approve creates a payment link, paying it confirms the booking and shows the code on the status page.
- [ ] Reject sends the rejection message.
- [ ] Event: accept, then finalize Online (amount required, link works, paying confirms and blocks the hours), and finalize Cash.
- [ ] Event income appears on the Revenue page under Events.

Settings and messages
- [ ] Change a price in Settings, the customer page and the next quote use it. Close a date, it shows no slots.
- [ ] Each message in notifications_log shows sent (or skipped before WhatsApp is set up).

Before going live: switch Razorpay to live keys and webhook, set the real domain, make a new QR poster, add rate limiting (Vercel firewall or Cloudflare Turnstile) on /api/book and /api/request.
