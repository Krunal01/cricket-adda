import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// GET /api/status/<request id>  -> what the customer sees about a time request or an event request.
// The id is a random UUID, so only the person who sent the request has the link.
export async function GET(_: Request, { params }: { params: { id: string } }) {
  if (!/^[0-9a-f-]{36}$/.test(params.id)) return NextResponse.json({ error: 'not found' }, { status: 404 });
  const sb = db();
  const { data: t }: any = await sb.from('time_requests')
    .select('status,business_date,start_hour,duration_hours,quoted_amount,payment_link,booking_id,customers(name),sports(name)').eq('id', params.id).maybeSingle();
  if (t) {
    let code = null;
    if (t.status === 'paid' && t.booking_id) code = (await sb.from('bookings').select('code').eq('id', t.booking_id).maybeSingle()).data?.code;
    return NextResponse.json({ kind: 'time', ...t, code, name: t.customers?.name, sport: t.sports?.name });
  }
  const { data: e } = await sb.from('event_requests')
    .select('status,name,type,event_date,start_hour,hours,guests,amount,payment_mode,payment_link').eq('id', params.id).maybeSingle();
  if (e) return NextResponse.json({ kind: 'event', ...e });
  return NextResponse.json({ error: 'not found' }, { status: 404 });
}
