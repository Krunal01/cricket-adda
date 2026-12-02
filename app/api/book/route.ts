import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase';
import { rzp } from '@/lib/razorpay';
import { getSettings } from '@/lib/settings';
import { quote } from '@/lib/pricing';
import { slotStart, todayIST, addDays } from '@/lib/time';

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

// POST /api/book  { name, phone, sport, date, start, duration }
// Price is always calculated here on the server. The amount sent by the browser is never trusted.
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const name = String(b.name || '').trim().slice(0, 60);
  const phone = String(b.phone || '').replace(/\D/g, '').slice(-10);
  const date = String(b.date || ''), h = Number(b.start), n = Number(b.duration);
  if (!name || phone.length !== 10) return fail('Enter your name and a 10-digit phone number.');
  const sb = db();
  const { pricing, hours } = await getSettings();
  const t = todayIST();
  const { data: ov } = await sb.from('date_overrides').select('*').eq('date', date).maybeSingle();
  const open = ov?.open_hour ?? hours.open, close = ov?.close_hour ?? hours.close;
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < t || date > addDays(t, hours.max_days_ahead - 1) || ov?.is_closed ||
    !Number.isInteger(h) || !Number.isInteger(n) || n < 1 || n > 5 || h < open || h + n > close
  ) return fail('That slot is not available.');
  const { data: sp } = await sb.from('sports').select('id').eq('name', b.sport).maybeSingle();
  if (!sp) return fail('Pick cricket or football.');
  const s = slotStart(date, h), e = slotStart(date, h + n);
  if (+s <= Date.now()) return fail('That time has already passed.');
  const q = quote(pricing, h, n);

  const { data: id, error } = await sb.rpc('create_hold', {
    p_name: name, p_phone: phone, p_sport: sp.id, p_date: date, p_start: s.toISOString(), p_end: e.toISOString(),
    p_dur: n, p_sub: q.subtotal, p_disc: q.discount, p_amt: q.total, p_hold: hours.hold_minutes,
  });
  if (error) return error.code === '23P01' ? fail('Sorry, that slot was just taken. Please pick another.', 409) : fail('Could not hold the slot. Try again.', 500);

  try {
    const order = await rzp().orders.create({ amount: q.total * 100, currency: 'INR', receipt: String(id), notes: { booking_id: String(id) } });
    await sb.from('bookings').update({ razorpay_order_id: order.id }).eq('id', id);
    return NextResponse.json({ booking_id: id, order_id: order.id, amount: order.amount, key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID, name, phone });
  } catch {
    await sb.from('bookings').update({ status: 'cancelled' }).eq('id', id); // release the slot
    return fail('Payment could not start. Try again.', 502);
  }
}
