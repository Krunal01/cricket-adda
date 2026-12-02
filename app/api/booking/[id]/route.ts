import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// GET /api/booking/<id>  -> status, and the code once payment is confirmed.
// The booking id is a random UUID, so only the person who booked has the link.
export async function GET(_: Request, { params }: { params: { id: string } }) {
  if (!/^[0-9a-f-]{36}$/.test(params.id)) return NextResponse.json({ error: 'not found' }, { status: 404 });
  const { data } = await db().from('bookings')
    .select('status,code,business_date,start_at,duration_hours,amount,discount,sports(name)').eq('id', params.id).maybeSingle();
  if (!data) return NextResponse.json({ error: 'not found' }, { status: 404 });
  const ok = data.status === 'confirmed' || data.status === 'used';
  return NextResponse.json({ ...data, code: ok ? data.code : null });
}
