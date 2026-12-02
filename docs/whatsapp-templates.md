# WhatsApp message templates (submit for approval, category: Utility, language: English)

Create these in WhatsApp Business Manager. The template NAME must match exactly, and the variables {{1}}, {{2}}… must be in this order.
Do not start or end a template with a variable. The same variable order is used for the SMS fallback (var1, var2…).

| Name | Variables in order | Suggested text |
|---|---|---|
| booking_confirmed | 1 name, 2 sport, 3 date, 4 time, 5 amount, 6 code, 7 link | Hi {{1}}, your {{2}} booking at Cricket Adda is confirmed for {{3}}, {{4}}. Paid: ₹{{5}}. Your code: {{6}}. Show it at the turf, it works once. Details: {{7}} |
| request_received | 1 name, 2 link | Hi {{1}}, we received your request at Cricket Adda. We will confirm soon. You pay only after we approve. Status: {{2}} |
| request_approved | 1 name, 2 sport, 3 date, 4 time, 5 amount, 6 payment link | Hi {{1}}, your {{2}} request for {{3}}, {{4}} is approved. Amount: ₹{{5}}. Pay here to confirm: {{6}} |
| request_rejected | 1 name, 2 date | Hi {{1}}, sorry, we cannot offer the time you requested on {{2}}. Message us for another time. |
| event_received | 1 name, 2 type, 3 date, 4 link | Hi {{1}}, we received your {{2}} request for {{3}}. We will update you soon. Status: {{4}} |
| event_accepted | 1 name, 2 type, 3 date | Hi {{1}}, we accepted your {{2}} request for {{3}}. We will contact you on this number to discuss the event details and pricing. |
| event_declined | 1 name, 2 type, 3 date | Hi {{1}}, sorry, we cannot host your {{2}} on {{3}}. You can send a request for another date. |
| event_payment_link | 1 name, 2 type, 3 date, 4 time, 5 hours, 6 people, 7 amount, 8 link | Hi {{1}}, your {{2}} is set. Date: {{3}}. Time: {{4}}. Hours: {{5}}. People: {{6}}. Amount: ₹{{7}}. Pay here to confirm: {{8}} |
| event_confirmed | 1 name, 2 type, 3 date, 4 time, 5 hours, 6 people, 7 amount | Hi {{1}}, your {{2}} is confirmed. Date: {{3}}. Time: {{4}}. Hours: {{5}}. People: {{6}}. Amount: {{7}}. See you at Cricket Adda! |
| payment_received | 1 name, 2 type, 3 date, 4 amount | Hi {{1}}, we received ₹{{4}} for your {{2}} on {{3}}. Thank you! |
| booking_cancelled | 1 name, 2 date, 3 note | Hi {{1}}, your booking on {{2}} was cancelled. {{3}} |

Every send is stored in the notifications_log table (channel and status), so failures are visible.
