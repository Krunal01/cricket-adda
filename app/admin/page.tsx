import Link from 'next/link';
import AdminTabs from '@/components/AdminTabs';
import LoadingLink from '@/components/LoadingLink';
import CodeCheck from '@/components/CodeCheck';
import { requireAdmin } from '@/lib/auth';
import { monthStats } from '@/lib/revenue';
import { todayIST } from '@/lib/time';
import { inr } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

export default async function Overview() {
  const a = await requireAdmin();
  const r = a.role === 'owner' ? await monthStats(todayIST().slice(0, 7)) : null;
  return (
    <div className="wrap">
      <AdminTabs role={a.role} active="/admin" />
      {r && (
        <>
          <h2>This month</h2>
          <div className="card"><div className="big">{inr(r.total)}</div>
            <p className="mute">{r.rows.length} bookings · {r.hours} hours played</p>
            <LoadingLink className="btn sm alt" style={{ marginTop: 10 }} href="/admin/revenue">Revenue details</LoadingLink></div>
        </>
      )}
      <h2>Check a booking</h2>
      <CodeCheck />
    </div>
  );
}
