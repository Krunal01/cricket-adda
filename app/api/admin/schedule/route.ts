import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase';
import { getAdmin } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { quote } from '@/lib/pricing';
import { rzp } from '@/lib/razorpay';
import { slotStart, pd } from '@/lib/time';
import { notify } from '@/lib/notify';

const err = (error: string, status = 400) => NextResponse.json({ error }, { status });
const taken = 'Those hours are already taken.';

// POST /api/admin/schedule  { action: 'block' | 'unblock' | 'cancel' | 'offline', ... }
export async function POST(req: Request) {
  const a = await getAdmin();
  if (!a) return err('unauthorized', 401);
  const b = await req.json();
  const sb = db();

  if (b.action === 'block') {
    const h = +b.start, n = +b.duration || 1;
    const { error } = await sb.from('bookings').insert({
      kind: b.title ? 'event' : 'block', title: b.title || b.reason || 'Blocked', business_date: b.date,
      start_at: slotStart(b.date, h).toISOString(), end_at: slotStart(b.date, h + n).toISOString(),
      duration_hours: n, source: 'admin', status: 'confirmed',
    });
    return error ? err(error.code === '23P01' ? taken : 'Could not block', 409) : NextResponse.json({ ok: true });
  }

  if (b.action === 'unblock') {
    await sb.from('bookings').update({ status: 'cancelled' }).eq('id', b.id).in('kind', ['block', 'event']);
    return NextResponse.json({ ok: true });
  }

  if (b.action === 'cancel') {
    const { data: bk }: any = await sb.from('bookings').select('id,status,source,amount,business_date,customers(name,phone)').eq('id', b.id).eq('kind', 'booking').maybeSingle();
    if (!bk || !['held', 'confirmed'].includes(bk.status)) return err('This booking cannot be cancelled.', 409);
    let status = 'cancelled';
    if (b.refund) {
      if (a.role !== 'owner') return err('Only the owner can refund.', 403);
      const { data: pay } = await sb.from('payments').select('razorpay_payment_id,amount').eq('booking_id', bk.id).eq('status', 'captured').maybeSingle();
      if (pay) {
        try {
          const r = await rzp().payments.refund(pay.razorpay_payment_id, { amount: pay.amount });
          await sb.from('payments').update({ status: 'refunded', refund_id: r.id }).eq('razorpay_payment_id', pay.razorpay_payment_id);
          status = 'refunded';
        } catch { return err('Refund failed. Booking was not cancelled. Try again or refund in Razorpay.', 502); }
      }
    }
    await sb.from('bookings').update({ status }).eq('id', bk.id);
    if (bk.customers?.phone) await notify(bk.customers.phone, 'booking_cancelled', [bk.customers.name, pd(bk.business_date), status === 'refunded' ? 'Your payment will be refunded to your account.' : 'Please contact us if you have paid.']);
    return NextResponse.json({ ok: true, status });
  }

  if (b.action === 'offline') {
    const h = +b.start, n = +b.duration;
    const phone = String(b.phone || '').replace(/\D/g, '').slice(-10);
    if (!b.name || !Number.isInteger(h) || !Number.isInteger(n) || n < 1 || n > 8) return err('Check the name, start time and hours.');
    const { pricing } = await getSettings();
    const q = quote(pricing, h, n);
    const { data: sp } = await sb.from('sports').select('id').eq('name', b.sport).maybeSingle();
    let customer_id = null;
    if (phone.length === 10) {
      const { data: c } = await sb.from('customers').upsert({ name: b.name, phone }, { onConflict: 'phone' }).select('id').single();
      customer_id = c?.id;
    }
    const { error } = await sb.from('bookings').insert({
      customer_id, sport_id: sp?.id, business_date: b.date, start_at: slotStart(b.date, h).toISOString(),
      end_at: slotStart(b.date, h + n).toISOString(), duration_hours: n, source: 'offline',
      subtotal: q.subtotal, discount: q.discount, amount: q.total, payment_method: b.pay === 'upi' ? 'upi' : 'cash',
      status: 'confirmed', notes: customer_id ? null : b.name,
    });
    return error ? err(error.code === '23P01' ? taken : 'Could not add the booking', 409) : NextResponse.json({ ok: true, amount: q.total });
  }
  return err('unknown action');
}
