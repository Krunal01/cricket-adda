import Link from 'next/link';
import AdminTabs from '@/components/AdminTabs';
import LoadingLink from '@/components/LoadingLink';
import { requireAdmin } from '@/lib/auth';
import { rangeStats } from '@/lib/revenue';
import { todayIST, range } from '@/lib/time';
import { inr } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

const shift = (ym: string, n: number) => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};

const fmtDate = (d: string) =>
  new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export default async function Revenue({
  searchParams,
}: {
  searchParams: { m?: string; f?: string; from?: string; to?: string };
}) {
  const a = await requireAdmin(true);
  const today = todayIST();
  const filter = ['month', 'quarter', 'year', 'custom'].includes(searchParams.f || '')
    ? searchParams.f!
    : 'month';

  let from = '';
  let to = '';
  let label = '';
  const ym = /^\d{4}-\d{2}$/.test(searchParams.m || '') ? searchParams.m! : today.slice(0, 7);

  if (filter === 'month') {
    const [y, m] = ym.split('-').map(Number);
    from = `${ym}-01`;
    to = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
    label = new Date(ym + '-01T00:00:00Z').toLocaleDateString('en-IN', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
  } else if (filter === 'quarter') {
    const [y, m] = today.split('-').map(Number);
    const qStart = Math.floor((m - 1) / 3) * 3 + 1;
    const qEnd = qStart + 2;
    from = `${y}-${String(qStart).padStart(2, '0')}-01`;
    to = new Date(Date.UTC(y, qEnd, 0)).toISOString().slice(0, 10);
    label = `Q${Math.floor((m - 1) / 3) + 1} ${y}`;
  } else if (filter === 'year') {
    const y = today.slice(0, 4);
    from = `${y}-01-01`;
    to = `${y}-12-31`;
    label = `Year ${y}`;
  } else {
    from = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.from || '') ? searchParams.from! : today;
    to = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.to || '') ? searchParams.to! : today;
    if (from > to) [from, to] = [to, from];
    label = `${fmtDate(from)} – ${fmtDate(to)}`;
  }

  const r = await rangeStats(from, to);
  const pc = (x: number) => Math.round((x / (r.total || 1)) * 100);
  const dailyEntries = Object.entries(r.daily).sort(([a], [b]) => a.localeCompare(b));
  const maxEntry = dailyEntries.reduce(
    (best, cur) => (cur[1] > best[1] ? cur : best),
    ['', 0] as [string, number]
  );
  const max = Math.max(maxEntry[1], 1);

  return (
    <div className="wrap">
      <AdminTabs role={a.role} active="/admin/revenue" />

      <div className="tabs" style={{ marginTop: 14 }}>
        <LoadingLink className={`chip ${filter === 'month' ? 'on' : ''}`} href="/admin/revenue?f=month" style={{ whiteSpace: 'nowrap', padding: '8px 12px', fontSize: 13 }}>
          Current Month
        </LoadingLink>
        <LoadingLink className={`chip ${filter === 'quarter' ? 'on' : ''}`} href="/admin/revenue?f=quarter" style={{ whiteSpace: 'nowrap', padding: '8px 12px', fontSize: 13 }}>
          Current Quarter
        </LoadingLink>
        <LoadingLink className={`chip ${filter === 'year' ? 'on' : ''}`} href="/admin/revenue?f=year" style={{ whiteSpace: 'nowrap', padding: '8px 12px', fontSize: 13 }}>
          Current Year
        </LoadingLink>
        <LoadingLink className={`chip ${filter === 'custom' ? 'on' : ''}`} href={`/admin/revenue?f=custom&from=${from}&to=${to}`} style={{ whiteSpace: 'nowrap', padding: '8px 12px', fontSize: 13 }}>
          Custom Date
        </LoadingLink>
      </div>

      {filter === 'month' && (
        <div className="row nw" style={{ alignItems: 'center', marginTop: 12 }}>
          <LoadingLink className="btn sm alt" href={`/admin/revenue?f=month&m=${shift(ym, -1)}`}>‹</LoadingLink>
          <b style={{ flex: 1, textAlign: 'center' }}>{label}</b>
          <LoadingLink className="btn sm alt" href={`/admin/revenue?f=month&m=${shift(ym, 1)}`}>›</LoadingLink>
        </div>
      )}

      {filter === 'custom' && (
        <form method="GET" action="/admin/revenue" className="card" style={{ marginTop: 12 }}>
          <input type="hidden" name="f" value="custom" />
          <div className="row" style={{ gap: 8 }}>
            <div style={{ flex: '1 1 140px', minWidth: 0 }}>
              <label className="mute" style={{ fontSize: 12 }}>From</label>
              <input type="date" name="from" defaultValue={from} style={{ minWidth: 0 }} />
            </div>
            <div style={{ flex: '1 1 140px', minWidth: 0 }}>
              <label className="mute" style={{ fontSize: 12 }}>To</label>
              <input type="date" name="to" defaultValue={to} style={{ minWidth: 0 }} />
            </div>
          </div>
          <button className="btn sm" type="submit">Apply</button>
        </form>
      )}

      {(filter === 'quarter' || filter === 'year') && (
        <p className="mute" style={{ textAlign: 'center', marginTop: 10 }}><b>{label}</b></p>
      )}

      <div className="card" style={{ marginTop: 12 }}>
        <div className="big">{inr(r.total)}</div>
        <div className="bar">
          <i style={{ width: `${pc(r.cricket)}%`, background: '#D4201F' }} />
          <i style={{ width: `${pc(r.football)}%`, background: 'var(--lime)' }} />
          <i style={{ width: `${pc(r.events)}%`, background: '#6EC1FF' }} />
        </div>
        <div className="kv"><span>Cricket</span><span>{inr(r.cricket)}</span></div>
        <div className="kv"><span>Football</span><span>{inr(r.football)}</span></div>
        <div className="kv"><span>Events</span><span>{inr(r.events)}</span></div>
      </div>

      <div className="row nw" style={{ marginTop: 8 }}>
        <div className="card" style={{ flex: 1, padding: '10px 12px' }}><p className="mute" style={{ margin: '0 0 2px' }}>Online</p><b>{inr(r.online)}</b></div>
        <div className="card" style={{ flex: 1, padding: '10px 12px' }}><p className="mute" style={{ margin: '0 0 2px' }}>Offline</p><b>{inr(r.offline)}</b></div>
      </div>
      <div className="row nw" style={{ marginTop: 8 }}>
        <div className="card" style={{ flex: 1, padding: '10px 12px' }}><p className="mute" style={{ margin: '0 0 2px' }}>Bookings</p><b>{r.rows.length}</b></div>
        <div className="card" style={{ flex: 1, padding: '10px 12px' }}><p className="mute" style={{ margin: '0 0 2px' }}>Discounts given</p><b>{inr(r.discount)}</b></div>
      </div>

      <h2>Daily income</h2>
      <div className="card">
        <div className="bars">
          {dailyEntries.map(([d, v]) => (
            <i key={d} title={`${fmtDate(d)}: ${inr(v)}`} style={{ height: `${Math.round((v / max) * 100)}%` }} />
          ))}
        </div>
        <p className="mute" style={{ marginTop: 6 }}>
          Highest day {inr(maxEntry[1])}{maxEntry[0] ? ` (${fmtDate(maxEntry[0])})` : ''}
        </p>
      </div>

      <h2>Bookings</h2>
      <div className="card" style={{ padding: '4px 14px' }}>
        {r.rows.length === 0 && <p className="mute" style={{ padding: '10px 0' }}>No bookings in this period.</p>}
        {r.rows.map((b: any) => {
          const h = Math.round((+new Date(b.start_at) - Date.parse(`${b.business_date}T00:00:00+05:30`)) / 3600000);
          const customerName = b.kind === 'event' ? b.title : b.customers?.name || 'Walk-in';
          const customerPhone = b.customers?.phone || '—';
          return (
            <div className="sched" key={b.id} style={{ alignItems: 'center', gap: 10 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div><b>{customerName}</b> · {b.kind === 'event' ? 'Event' : b.sports?.name}</div>
                <div className="mute" style={{ fontSize: 13 }}>{customerPhone}</div>
                <div className="mute" style={{ fontSize: 13 }}>{fmtDate(b.business_date)} · {range(h, b.duration_hours)}</div>
                <div className="mute" style={{ fontSize: 13, textTransform: 'capitalize' }}>{b.payment_method === 'razorpay' ? 'Online' : b.payment_method}</div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <b>{inr(b.amount)}</b>
                {b.discount ? <div className="mute" style={{ fontSize: 12 }}>discount {inr(b.discount)}</div> : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
