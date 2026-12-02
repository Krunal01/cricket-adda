import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase';
import { getSettings } from '@/lib/settings';
import { notify, site } from '@/lib/notify';
import { todayIST, addDays } from '@/lib/time';

const fail = (error: string) => NextResponse.json({ error }, { status: 400 });

// POST /api/request  { type: 'time' | 'event', name, phone, date, ... }
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const name = String(b.name || '').trim().slice(0, 60);
  const phone = String(b.phone || '').replace(/\D/g, '').slice(-10);
  const date = String(b.date || '');
  if (!name || phone.length !== 10) return fail('Enter your name and a 10-digit phone number.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < todayIST() || date > addDays(todayIST(), 120)) return fail('Pick a valid date.');
  const sb = db();
  const notes = String(b.notes || '').slice(0, 300);

  if (b.type === 'time') {
    const h = Number(b.start), n = Number(b.duration);
    const { hours } = await getSettings();
    if (!Number.isInteger(h) || h < 0 || h > 23 || !Number.isInteger(n) || n < 1 || n > 5) return fail('Check the time and hours.');
    if (h >= hours.open && h + n <= hours.close) return fail('That time is open for normal booking. Pick it on the booking page.');
    const { data: sp } = await sb.from('sports').select('id').eq('name', b.sport).maybeSingle();
    if (!sp) return fail('Pick cricket or football.');
    const { data: c } = await sb.from('customers').upsert({ name, phone }, { onConflict: 'phone' }).select('id').single();
    const { data: r, error } = await sb.from('time_requests').insert({ customer_id: c!.id, sport_id: sp.id, business_date: date, start_hour: h, duration_hours: n, notes }).select('id').single();
    if (error) return fail('Could not send the request.');
    await notify(phone, 'request_received', [name, `${site()}/status/${r.id}`]);
    return NextResponse.json({ id: r.id });
  }

  if (b.type === 'event') {
    const h = Number(String(b.time || '19:00').split(':')[0]), n = Number(b.hours);
    if (!Number.isInteger(h) || !Number.isInteger(n) || n < 1 || n > 12) return fail('Check the time and hours.');
    const type = ['Birthday', 'Tournament', 'Corporate', 'Other'].includes(b.etype) ? b.etype : 'Other';
    const { data: r, error } = await sb.from('event_requests').insert({ name, phone, type, event_date: date, start_hour: h, hours: n, guests: String(b.guests || '').slice(0, 20), notes }).select('id').single();
    if (error) return fail('Could not send the request.');
    await notify(phone, 'event_received', [name, type, date, `${site()}/status/${r.id}`]);
    return NextResponse.json({ id: r.id });
  }
  return fail('Unknown request.');
}
