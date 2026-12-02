import crypto from 'crypto';
import { db } from '@/lib/supabase';
import { rzp } from '@/lib/razorpay';
import { notify, notifyBooking } from '@/lib/notify';
import { pd } from '@/lib/time';

// Razorpay Dashboard > Webhooks: URL https://YOUR-DOMAIN/api/razorpay/webhook
// Events: payment.captured (website checkout) and payment_link.paid (time requests and events).
// This is the ONLY place a paid booking becomes confirmed. The browser redirect never confirms anything.
export async function POST(req: Request) {
  const raw = await req.text();
  const sig = req.headers.get('x-razorpay-signature') || '';
  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET!).update(raw).digest('hex');
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected)))
    return new Response('bad signature', { status: 400 });

  const ev = JSON.parse(raw);
  const sb = db();
  let p: any = null, result: string | null = null, bookingId: string | null = null;

  if (ev.event === 'payment.captured') {
    p = ev.payload.payment.entity;
    const { data, error } = await sb.rpc('confirm_online_payment', { p_order: p.order_id, p_payment: p.id, p_amount: p.amount });
    if (error) return new Response('retry', { status: 500 }); // Razorpay will call again
    result = data;
    if (result === 'confirmed') {
      const { data: b } = await sb.from('bookings').select('id').eq('razorpay_order_id', p.order_id).maybeSingle();
      bookingId = b?.id || null;
      if (bookingId) await notifyBooking(bookingId);
    }
    if (result === 'unknown_order') result = null; // payment-link payments are handled by payment_link.paid below
  }

  if (ev.event === 'payment_link.paid') {
    p = ev.payload.payment.entity;
    bookingId = ev.payload.payment_link.entity.reference_id;
    const { data, error } = await sb.rpc('confirm_link_payment', { p_booking: bookingId, p_payment: p.id, p_amount: p.amount });
    if (error) return new Response('retry', { status: 500 });
    result = data;
    if (result === 'confirmed') {
      const { data: tr }: any = await sb.from('time_requests').update({ status: 'paid' }).eq('booking_id', bookingId).select('id').maybeSingle();
      if (tr) await notifyBooking(bookingId!);
      const { data: er }: any = await sb.from('event_requests').update({ status: 'confirmed' }).eq('booking_id', bookingId).select('name,phone,type,event_date,amount').maybeSingle();
      if (er) await notify(er.phone, 'payment_received', [er.name, er.type, pd(er.event_date), er.amount]);
    }
  }

  if (p && (result === 'needs_refund' || result === 'amount_mismatch')) {
    try {
      const r = await rzp().payments.refund(p.id, { amount: p.amount });
      await sb.from('payments').update({ status: 'refunded', refund_id: r.id }).eq('razorpay_payment_id', p.id);
    } catch {
      // Leave status as needs_refund. Check the payments table and refund from the Razorpay dashboard.
    }
  }
  return new Response('ok');
}
