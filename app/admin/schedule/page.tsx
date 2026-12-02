import AdminTabs from '@/components/AdminTabs';
import ScheduleClient from '@/components/ScheduleClient';
import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/supabase';
import { getSettings } from '@/lib/settings';
import { todayIST, addDays } from '@/lib/time';

export const dynamic = 'force-dynamic';

export default async function Schedule({ searchParams }: { searchParams: { d?: string } }) {
  const a = await requireAdmin();
  const { pricing, hours } = await getSettings();
  const t = todayIST();
  const dates = Array.from({ length: hours.max_days_ahead + 7 }, (_, i) => addDays(t, i));
  const date = searchParams.d && dates.includes(searchParams.d) ? searchParams.d : t;
  const { data } = await db().from('bookings')
    .select('id,kind,status,title,start_at,duration_hours,source,customers(name),sports(name),notes')
    .eq('business_date', date).in('status', ['held', 'confirmed', 'used']);
  const base = Date.parse(`${date}T00:00:00+05:30`);
  const now = Date.now();
  const entries = (data || [])
    .filter((r: any) => r.status !== 'held' || true)
    .map((r: any) => ({
      id: r.id, kind: r.kind, status: r.status, title: r.title, source: r.source,
      startHour: Math.round((+new Date(r.start_at) - base) / 3600000), dur: r.duration_hours,
      name: r.customers?.name || r.notes, sport: r.sports?.name,
    }));
  return (
    <div className="wrap">
      <AdminTabs role={a.role} active="/admin/schedule" />
      <h2>Day schedule</h2>
      <ScheduleClient date={date} dates={dates} open={hours.open} close={hours.close} entries={entries} pricing={pricing} role={a.role} />
    </div>
  );
}
