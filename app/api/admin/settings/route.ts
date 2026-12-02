import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase';
import { getAdmin } from '@/lib/auth';

const err = (error: string, status = 400) => NextResponse.json({ error }, { status });
const num = (x: any, min: number, max: number) => { const n = Number(x); return Number.isFinite(n) && n >= min && n <= max ? Math.round(n) : null; };

// POST /api/admin/settings (owner only)
//   { action: 'save', pricing: {...}, hours: {...} } | { action: 'override_set', date, is_closed, open_hour, close_hour, note } | { action: 'override_delete', date }
export async function POST(req: Request) {
  const a = await getAdmin();
  if (!a || a.role !== 'owner') return err('Only the owner can change settings.', 403);
  const b = await req.json();
  const sb = db();
  if (b.action === 'save') {
    const p = b.pricing, h = b.hours;
    const pricing = { day_rate: num(p.day_rate, 0, 100000), night_rate: num(p.night_rate, 0, 100000), day_from: num(p.day_from, 0, 23), night_from: num(p.night_from, 0, 23),
      discount_percent: num(p.discount_percent, 0, 90), discount_min_hours: num(p.discount_min_hours, 1, 12) };
    const hours = { open: num(h.open, 0, 30), close: num(h.close, 1, 31), max_days_ahead: num(h.max_days_ahead, 1, 60), hold_minutes: num(h.hold_minutes, 5, 60),
      request_hold_minutes: num(h.request_hold_minutes, 20, 1440), event_hold_hours: num(h.event_hold_hours, 1, 240) };
    if (Object.values(pricing).includes(null as any) || Object.values(hours).includes(null as any) || hours.close! <= hours.open!) return err('Check the numbers.');
    await sb.from('settings').upsert([{ key: 'pricing', value: pricing }, { key: 'hours', value: hours }]);
    return NextResponse.json({ ok: true });
  }
  if (b.action === 'override_set') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date)) return err('Pick a date.');
    await sb.from('date_overrides').upsert({ date: b.date, is_closed: !!b.is_closed, open_hour: b.is_closed ? null : num(b.open_hour, 0, 30), close_hour: b.is_closed ? null : num(b.close_hour, 1, 31), note: String(b.note || '').slice(0, 100) });
    return NextResponse.json({ ok: true });
  }
  if (b.action === 'override_delete') { await sb.from('date_overrides').delete().eq('date', b.date); return NextResponse.json({ ok: true }); }
  return err('unknown action');
}
