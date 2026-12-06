import { db } from './supabase';
export async function rangeStats(from: string, to: string) {
  const { data } = await db()
    .from('bookings')
    .select('id,kind,title,business_date,start_at,duration_hours,amount,discount,source,payment_method,sports(name),customers(name,phone)')
    .in('kind', ['booking', 'event']).in('status', ['confirmed', 'used'])
    .gte('business_date', from).lte('business_date', to)
    .order('business_date', { ascending: false }).order('start_at', { ascending: false });
  const rows: any[] = data || [];
  const sum = (f: (r: any) => boolean) => rows.filter(f).reduce((a, r) => a + r.amount, 0);
  const daily: Record<string, number> = {};
  rows.forEach((r) => (daily[r.business_date] = (daily[r.business_date] || 0) + r.amount));
  return {
    rows, daily, total: sum(() => true),
    online: sum((r) => r.payment_method === 'razorpay'), offline: sum((r) => r.payment_method !== 'razorpay'), events: sum((r) => r.kind === 'event'),
    cricket: sum((r) => r.sports?.name === 'Cricket'), football: sum((r) => r.sports?.name === 'Football'),
    discount: rows.reduce((a, r) => a + r.discount, 0), hours: rows.reduce((a, r) => a + r.duration_hours, 0),
  };
}

export async function monthStats(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  const from = `${ym}-01`;
  const to = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  const res = await rangeStats(from, to);
  return { ...res, days: +to.slice(8) };
}
