import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase';
import { getSettings } from '@/lib/settings';
import { slotStart, todayIST, addDays } from '@/lib/time';

export const dynamic = 'force-dynamic';

// GET /api/availability?date=YYYY-MM-DD&duration=2  ->  which start times are free
export async function GET(req: Request) {
  try {
    const u = new URL(req.url);
    const date = u.searchParams.get('date') || '';
    const dur = Math.min(5, Math.max(1, Math.round(+(u.searchParams.get('duration') || 1))));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ error: 'bad date' }, { status: 400 });
    const { pricing, hours } = await getSettings();
    const t = todayIST();
    if (date < t || date > addDays(t, hours.max_days_ahead - 1)) return NextResponse.json({ slots: [], pricing, hours });
    const sb = db();
    const { data: ov } = await sb.from('date_overrides').select('*').eq('date', date).maybeSingle();
    if (ov?.is_closed) return NextResponse.json({ slots: [], pricing, hours, closed: true });
    const open = ov?.open_hour ?? hours.open, close = ov?.close_hour ?? hours.close;
    const { data: rows } = await sb.from('bookings').select('start_at,end_at,status,hold_expires_at')
      .eq('business_date', date).in('status', ['held', 'confirmed', 'used']);
    const now = Date.now();
    const busy = (rows || [])
      .filter((r) => r.status !== 'held' || new Date(r.hold_expires_at).getTime() > now)
      .map((r) => [+new Date(r.start_at), +new Date(r.end_at)]);
    const slots = [];
    for (let h = open; h < close; h++) {
      const s = +slotStart(date, h), e = s + dur * 3600000;
      slots.push({ h, free: h + dur <= close && s > now && !busy.some(([a, b]) => s < b && e > a) });
    }
    return NextResponse.json({ slots, pricing, hours });
  } catch (err) {
    console.error('/api/availability error:', err);
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Server error' }, { status: 500 });
  }
}
