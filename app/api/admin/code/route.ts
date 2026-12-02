import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase';
import { getAdmin } from '@/lib/auth';

// POST /api/admin/code  { action: 'find' | 'confirm', code }
export async function POST(req: Request) {
  const a = await getAdmin();
  if (!a) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { action, code } = await req.json();
  const c = String(code || '').trim().toUpperCase();
  const sb = db();
  const { data: b } = await sb.from('bookings')
    .select('id,status,code,business_date,start_at,duration_hours,amount,source,payment_method,customers(name,phone),sports(name)')
    .eq('code', c).maybeSingle();
  if (!b) return NextResponse.json({ error: 'No booking with this code.' }, { status: 404 });
  if (action === 'confirm') {
    // One atomic update: it only succeeds while the status is still "confirmed", so a code works once.
    const { data: u } = await sb.from('bookings')
      .update({ status: 'used', code_used_at: new Date().toISOString(), used_by: a.id })
      .eq('id', b.id).eq('status', 'confirmed').select('id');
    if (!u?.length)
      return NextResponse.json({ error: b.status === 'used' ? 'Already used. This code no longer works.' : `This booking is ${b.status}.` }, { status: 409 });
    return NextResponse.json({ ok: true, booking: { ...b, status: 'used' } });
  }
  return NextResponse.json({ booking: b });
}
