import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase';
import { getAdmin } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { quote } from '@/lib/pricing';
import { payLink } from '@/lib/razorpay';
import { notify, site } from '@/lib/notify';
import { slotStart, fmtHour, pd } from '@/lib/time';

const err = (error: string, status = 400) => NextResponse.json({ error }, { status });

// POST /api/admin/requests  { action, id, ... }
export async function POST(req: Request) {
  const a = await getAdmin();
  if (!a) return err('unauthorized', 401);
  const b = await req.json();
  const sb = db();
  const { pricing, hours } = await getSettings();

  if (b.action === 'time_approve' || b.action === 'time_reject') {
    const { data: r }: any = await sb.from('time_requests').select('*,customers(name,phone),sports(name)').eq('id', b.id).eq('status', 'pending').maybeSingle();
    if (!r) return err('Request not found or already answered.', 404);
    const { name, phone } = r.customers;
    if (b.action === 'time_reject') {
      await sb.from('time_requests').update({ status: 'rejected' }).eq('id', r.id);
      await notify(phone, 'request_rejected', [name, pd(r.business_date)]);
      return NextResponse.json({ ok: true });
    }
    const q = quote(pricing, r.start_hour, r.duration_hours);
    const { data: bk, error } = await sb.from('bookings').insert({
      customer_id: r.customer_id, sport_id: r.sport_id, business_date: r.business_date,
      start_at: slotStart(r.business_date, r.start_hour).toISOString(), end_at: slotStart(r.business_date, r.start_hour + r.duration_hours).toISOString(),
      duration_hours: r.duration_hours, source: 'request', subtotal: q.subtotal, discount: q.discount, amount: q.total,
      payment_method: 'razorpay', status: 'held', hold_expires_at: new Date(Date.now() + hours.request_hold_minutes * 60000).toISOString(),
    }).select('id').single();
    if (error) return err(error.code === '23P01' ? 'That time is not free. Check the schedule.' : 'Could not hold the slot.', 409);
    try {
      const link = await payLink({ amount: q.total, ref: bk.id, desc: `${r.sports.name} ${r.business_date}`, name, phone, expireMin: hours.request_hold_minutes, callback: `${site()}/status/${r.id}` });
      await sb.from('time_requests').update({ status: 'approved', quoted_amount: q.total, payment_link: link.url, booking_id: bk.id }).eq('id', r.id);
      await notify(phone, 'request_approved', [name, r.sports.name, pd(r.business_date), `${fmtHour(r.start_hour)} to ${fmtHour(r.start_hour + r.duration_hours)}`, q.total, link.url]);
      return NextResponse.json({ ok: true, amount: q.total });
    } catch {
      await sb.from('bookings').update({ status: 'cancelled' }).eq('id', bk.id);
      return err('Could not create the payment link. Try again.', 502);
    }
  }

  if (b.action === 'event_accept' || b.action === 'event_decline') {
    const { data: e } = await sb.from('event_requests').select('*').eq('id', b.id).eq('status', 'pending').maybeSingle();
    if (!e) return err('Request not found or already answered.', 404);
    const ok = b.action === 'event_accept';
    await sb.from('event_requests').update({ status: ok ? 'accepted' : 'declined' }).eq('id', e.id);
    await notify(e.phone, ok ? 'event_accepted' : 'event_declined', [e.name, e.type, pd(e.event_date)]);
    return NextResponse.json({ ok: true });
  }

  if (b.action === 'event_finalize') {
    const { data: e } = await sb.from('event_requests').select('*').eq('id', b.id).eq('status', 'accepted').maybeSingle();
    if (!e) return err('Request not found or not accepted.', 404);
    const online = b.mode === 'online', amount = Math.round(Number(b.amount) || 0);
    if (online && amount < 1) return err('Enter the final amount for the online payment.');
    const { data: bk, error } = await sb.from('bookings').insert({
      kind: 'event', title: `${e.type} – ${e.name}`, business_date: e.event_date,
      start_at: slotStart(e.event_date, e.start_hour).toISOString(), end_at: slotStart(e.event_date, e.start_hour + e.hours).toISOString(),
      duration_hours: e.hours, source: 'admin', amount, subtotal: amount, payment_method: online ? 'razorpay' : 'cash',
      status: online ? 'held' : 'confirmed', hold_expires_at: online ? new Date(Date.now() + hours.event_hold_hours * 3600000).toISOString() : null,
    }).select('id').single();
    if (error) return err(error.code === '23P01' ? 'Those hours are taken. Move the other booking or change the time first.' : 'Could not block the hours.', 409);
    const when = `${fmtHour(e.start_hour)} to ${fmtHour(e.start_hour + e.hours)}`;
    const base = [e.name, e.type, pd(e.event_date), when, `${e.hours} hrs`, e.guests || '-', amount || 'to be paid at the turf'];
    if (online) {
      try {
        const link = await payLink({ amount, ref: bk.id, desc: `${e.type} ${e.event_date}`, name: e.name, phone: e.phone, expireMin: hours.event_hold_hours * 60, callback: `${site()}/status/${e.id}` });
        await sb.from('event_requests').update({ status: 'awaiting_payment', payment_mode: 'online', amount, payment_link: link.url, booking_id: bk.id }).eq('id', e.id);
        await notify(e.phone, 'event_payment_link', [...base, link.url]);
      } catch {
        await sb.from('bookings').update({ status: 'cancelled' }).eq('id', bk.id);
        return err('Could not create the payment link. Try again.', 502);
      }
    } else {
      await sb.from('event_requests').update({ status: 'confirmed', payment_mode: 'cash', amount, booking_id: bk.id }).eq('id', e.id);
      await notify(e.phone, 'event_confirmed', base);
    }
    return NextResponse.json({ ok: true });
  }
  return err('unknown action');
}
