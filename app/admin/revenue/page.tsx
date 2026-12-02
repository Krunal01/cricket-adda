import Link from 'next/link';
import AdminTabs from '@/components/AdminTabs';
import { requireAdmin } from '@/lib/auth';
import { monthStats } from '@/lib/revenue';
import { todayIST } from '@/lib/time';
import { inr } from '@/lib/pricing';
import { fmtHour } from '@/lib/time';

export const dynamic = 'force-dynamic';

const shift = (ym: string, n: number) => { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return d.toISOString().slice(0, 7); };

export default async function Revenue({ searchParams }: { searchParams: { m?: string } }) {
  const a = await requireAdmin(true);
  const ym = /^\d{4}-\d{2}$/.test(searchParams.m || '') ? searchParams.m! : todayIST().slice(0, 7);
  const r = await monthStats(ym);
  const pc = (x: number) => Math.round((x / (r.total || 1)) * 100);
  const days = Array.from({ length: r.days }, (_, i) => r.daily[`${ym}-${String(i + 1).padStart(2, '0')}`] || 0);
  const max = Math.max(...days, 1);
  const label = new Date(ym + '-01T00:00:00Z').toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return (
    <div className="wrap">
      <AdminTabs role={a.role} active="/admin/revenue" />
      <div className="row nw" style={{ alignItems: 'center', marginTop: 14 }}>
        <Link className="btn sm alt" href={`/admin/revenue?m=${shift(ym, -1)}`}>‹</Link>
        <b style={{ flex: 1, textAlign: 'center' }}>{label}</b>
        <Link className="btn sm alt" href={`/admin/revenue?m=${shift(ym, 1)}`}>›</Link>
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        <div className="big">{inr(r.total)}</div>
        <div className="bar"><i style={{ width: `${pc(r.cricket)}%`, background: '#D4201F' }} /><i style={{ width: `${pc(r.football)}%`, background: 'var(--lime)' }} /><i style={{ width: `${pc(r.events)}%`, background: '#6EC1FF' }} /></div>
        <div className="kv"><span>Cricket</span><span>{inr(r.cricket)}</span></div>
        <div className="kv"><span>Football</span><span>{inr(r.football)}</span></div>
        <div className="kv"><span>Events</span><span>{inr(r.events)}</span></div>
      </div>
      <div className="row nw" style={{ marginTop: 8 }}>
        <div className="card" style={{ flex: 1 }}><p className="mute">Online</p><b>{inr(r.online)}</b></div>
        <div className="card" style={{ flex: 1 }}><p className="mute">Offline</p><b>{inr(r.offline)}</b></div>
      </div>
      <div className="row nw" style={{ marginTop: 8 }}>
        <div className="card" style={{ flex: 1 }}><p className="mute">Bookings</p><b>{r.rows.length}</b></div>
        <div className="card" style={{ flex: 1 }}><p className="mute">Discounts given</p><b>{inr(r.discount)}</b></div>
      </div>
      <h2>Daily income</h2>
      <div className="card"><div className="bars">{days.map((v, i) => <i key={i} title={`${i + 1}: ${inr(v)}`} style={{ height: `${Math.round((v / max) * 100)}%` }} />)}</div>
        <p className="mute" style={{ marginTop: 6 }}>Highest day {inr(max)}</p></div>
      <h2>Bookings</h2>
      <div className="card" style={{ padding: '4px 14px' }}>
        {r.rows.length === 0 && <p className="mute" style={{ padding: '10px 0' }}>No bookings this month.</p>}
        {r.rows.map((b: any) => {
          const h = Math.round((+new Date(b.start_at) - Date.parse(`${b.business_date}T00:00:00+05:30`)) / 3600000);
          return (
            <div className="sched" key={b.id}>
              <span><b>{b.kind === 'event' ? b.title : b.customers?.name || 'Walk-in'}</b> · {b.kind === 'event' ? 'Event' : b.sports?.name}<br /><span className="mute">{b.business_date}, {fmtHour(h)} · {b.duration_hours} hr · {b.payment_method === 'razorpay' ? 'online' : b.payment_method}</span></span>
              <span style={{ textAlign: 'right' }}><b>{inr(b.amount)}</b>{b.discount ? <><br /><span className="mute">discount {inr(b.discount)}</span></> : null}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
