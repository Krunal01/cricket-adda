import { db } from './supabase';
import { fmtHour, pd } from './time';

// Sends a WhatsApp template message, falls back to SMS (MSG91) if configured, and always logs the result.
// Never throws, so a messaging problem can never break a booking.
// Template names and their variables (in order) are listed in docs/whatsapp-templates.md.
export async function notify(phone: string, template: string, vars: (string | number)[]) {
  const to = '91' + String(phone).replace(/\D/g, '').slice(-10);
  const v = vars.map(String);
  let status = 'skipped', channel = 'none';
  try {
    if (process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID) {
      const r = await fetch(`https://graph.facebook.com/v20.0/${process.env.WHATSAPP_PHONE_ID}/messages`, {
        method: 'POST', headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'template',
          template: { name: template, language: { code: process.env.WHATSAPP_TEMPLATE_LANG || 'en_US' }, components: [{ type: 'body', parameters: v.map((text) => ({ type: 'text', text })) }] } }),
      });
      if (r.ok) { status = 'sent'; channel = 'whatsapp'; } else { status = 'failed'; console.error('WhatsApp API error:', r.status, await r.text()); }
    }
    const tid = process.env['MSG91_TEMPLATE_' + template.toUpperCase()];
    if (status !== 'sent' && process.env.MSG91_AUTH_KEY && tid) {
      const rec: any = { mobiles: to }; v.forEach((x, i) => (rec['var' + (i + 1)] = x));
      const r = await fetch('https://control.msg91.com/api/v5/flow', {
        method: 'POST', headers: { authkey: process.env.MSG91_AUTH_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ template_id: tid, recipients: [rec] }),
      });
      status = r.ok ? 'sent' : 'failed'; channel = 'sms';
    }
  } catch { status = 'failed'; }
  await db().from('notifications_log').insert({ to_phone: to, template, payload: v, channel, status });
}

export const site = () => (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
const hourOf = (b: any) => Math.round((+new Date(b.start_at) - Date.parse(`${b.business_date}T00:00:00+05:30`)) / 3600000);

// Booking confirmed + code (online bookings and approved time requests)
export async function notifyBooking(bookingId: string) {
  const { data: b }: any = await db().from('bookings')
    .select('code,business_date,start_at,duration_hours,amount,customers(name,phone),sports(name)').eq('id', bookingId).maybeSingle();
  if (!b?.customers?.phone) return;
  await notify(b.customers.phone, 'booking_confirmed', [b.customers.name, b.sports?.name, pd(b.business_date),
    `${fmtHour(hourOf(b))} to ${fmtHour(hourOf(b) + b.duration_hours)}`, b.amount, b.code, `${site()}/booking/${bookingId}`]);
}
