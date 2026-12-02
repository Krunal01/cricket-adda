'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { fmtHour } from '@/lib/time';

const P: [string, string][] = [['day_rate', 'Day rate (₹ per hour)'], ['night_rate', 'Night rate (₹ per hour)'], ['day_from', 'Day rate starts at hour (6 = 6 AM)'], ['night_from', 'Night rate starts at hour (18 = 6 PM)'], ['discount_percent', 'Long-session discount (%)'], ['discount_min_hours', 'Discount from (hours)']];
const H: [string, string][] = [['open', 'Opens at hour (18 = 6 PM)'], ['close', 'Closes at hour (25 = 1 AM)'], ['max_days_ahead', 'Days ahead customers can book'], ['hold_minutes', 'Hold slot while paying (minutes)'], ['request_hold_minutes', 'Hold for approved requests (minutes)'], ['event_hold_hours', 'Hold for event payment (hours)']];

export default function SettingsClient({ pricing, hours, overrides }: { pricing: any; hours: any; overrides: any[] }) {
  const router = useRouter();
  const [p, setP] = useState<any>(pricing);
  const [h, setH] = useState<any>(hours);
  const [o, setO] = useState<any>({ date: '', closed: true, open: '18', close: '25', note: '' });
  const [msg, setMsg] = useState('');

  async function call(body: any, ok = 'Saved.') {
    const r = await fetch('/api/admin/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const d = await r.json();
    setMsg(r.ok ? ok : d.error); if (r.ok) router.refresh();
  }
  const field = (obj: any, set: any, [k, label]: [string, string]) => (
    <div key={k}><p className="mute" style={{ marginBottom: 4 }}>{label}</p><input type="number" value={obj[k]} onChange={(e) => set({ ...obj, [k]: e.target.value })} /></div>);

  return (
    <>
      <h2>Prices and discount</h2>
      <div className="card">{P.map((x) => field(p, setP, x))}</div>
      <h2>Hours and holds</h2>
      <div className="card">{H.map((x) => field(h, setH, x))}</div>
      <button className="btn" style={{ marginTop: 10 }} onClick={() => call({ action: 'save', pricing: p, hours: h })}>Save settings</button>
      {msg && <p className={msg === 'Saved.' ? 'ok' : 'err'} style={{ marginTop: 8 }}>{msg}</p>}

      <h2>Close a date or change its hours</h2>
      <div className="card">
        <input type="date" value={o.date} onChange={(e) => setO({ ...o, date: e.target.value })} />
        <select value={o.closed ? 'closed' : 'hours'} onChange={(e) => setO({ ...o, closed: e.target.value === 'closed' })}><option value="closed">Closed all day</option><option value="hours">Different hours</option></select>
        {!o.closed && <div className="row nw"><input type="number" value={o.open} onChange={(e) => setO({ ...o, open: e.target.value })} /><input type="number" value={o.close} onChange={(e) => setO({ ...o, close: e.target.value })} /></div>}
        <input placeholder="Note (for example Holi)" value={o.note} onChange={(e) => setO({ ...o, note: e.target.value })} />
        <button className="btn alt" onClick={() => o.date ? call({ action: 'override_set', date: o.date, is_closed: o.closed, open_hour: o.open, close_hour: o.close, note: o.note }, 'Date saved.') : setMsg('Pick a date.')}>Save date</button>
        {overrides.map((x) => (
          <div className="sched" key={x.date}>
            <span><b>{x.date}</b> · {x.is_closed ? 'Closed' : `${fmtHour(x.open_hour)} to ${fmtHour(x.close_hour)}`}{x.note ? ` · ${x.note}` : ''}</span>
            <button className="btn sm bad" onClick={() => call({ action: 'override_delete', date: x.date }, 'Removed.')}>Remove</button>
          </div>))}
      </div>
    </>
  );
}
