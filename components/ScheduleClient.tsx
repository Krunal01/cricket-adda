'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { quote, inr, type Pricing } from '@/lib/pricing';
import { fmtHour, range } from '@/lib/time';

type Entry = { id: string; kind: string; status: string; title?: string; startHour: number; dur: number; name?: string; sport?: string; source: string };

export default function ScheduleClient(p: { date: string; dates: string[]; open: number; close: number; entries: Entry[]; pricing: Pricing; role: string }) {
  const router = useRouter();
  const [f, setF] = useState({ name: '', phone: '', sport: 'Cricket', pay: 'cash', start: String(p.open), duration: '1' });
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const hours = Array.from({ length: p.close - p.open }, (_, i) => p.open + i);
  const q = quote(p.pricing, +f.start, +f.duration);
  const fmtDate = (d: string) =>
    new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  async function post(body: any) {
    setMsg('');
    setBusy(true);
    try {
      const r = await fetch('/api/admin/schedule', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ date: p.date, ...body }) });
      const d = await r.json();
      if (!r.ok) setMsg(d.error); else router.refresh();
      return r.ok;
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <select value={p.date} onChange={(e) => router.push(`/admin/schedule?d=${e.target.value}`)}>
        {p.dates.map((d) => <option key={d} value={d}>{fmtDate(d)}</option>)}
      </select>
      <div className="card" style={{ padding: '4px 14px' }}>
        {hours.map((h) => {
          const e = p.entries.find((x) => h >= x.startHour && h < x.startHour + x.dur);
          const first = e && e.startHour === h;
          return (
            <div className="sched" key={h} style={{ alignItems: 'center', gap: 10 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div>
                  {!e && <span className="mute">Free</span>}
                  {e && !first && <span className="mute">Same booking</span>}
                  {e && first && (e.kind === 'booking'
                    ? <><b>{e.sport}</b> · {e.name || 'Walk-in'}</>
                    : <><span className="tag">{e.kind === 'event' ? 'Event' : 'Blocked'}</span> {e.kind === 'event' ? e.title : ''}</>)}
                </div>
                <div className="mute" style={{ fontSize: 13, marginTop: 2 }}>
                  {range(h, 1)}
                  {e && first && e.kind === 'booking' && (
                    <> · {e.source}{e.status === 'held' ? ' · awaiting payment' : e.status === 'used' ? ' · played' : ' · unplayed'}</>
                  )}
                </div>
              </div>
              {!e && <button className="btn sm alt" disabled={busy} onClick={() => post({ action: 'block', start: h, duration: 1, reason: 'Blocked' })}>Block</button>}
              {e && first && e.kind !== 'booking' && <button className="btn sm alt" disabled={busy} onClick={() => post({ action: 'unblock', id: e.id })}>Open</button>}
              {e && first && e.kind === 'booking' && (
                <button className="btn sm bad" disabled={busy} onClick={() => {
                  if (!confirm('Cancel this booking?')) return;
                  const refund = e.source === 'online' && p.role === 'owner' && confirm('Refund the online payment too?');
                  post({ action: 'cancel', id: e.id, refund });
                }}>Cancel</button>
              )}
            </div>
          );
        })}
      </div>
      {msg && <p className="err" style={{ marginTop: 8 }}>{msg}</p>}

      <h2>Add an offline booking</h2>
      <div className="card">
        <input placeholder="Customer name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input placeholder="Phone number" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
        <div className="row nw">
          <select value={f.sport} onChange={(e) => setF({ ...f, sport: e.target.value })}><option>Cricket</option><option>Football</option></select>
          <select value={f.pay} onChange={(e) => setF({ ...f, pay: e.target.value })}><option value="cash">Cash</option><option value="upi">UPI at turf</option></select>
        </div>
        <div className="row nw">
          <select value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })}>
            {Array.from({ length: 19 }, (_, i) => i + 6).map((h) => <option key={h} value={h}>{fmtHour(h)}</option>)}
          </select>
          <select value={f.duration} onChange={(e) => setF({ ...f, duration: e.target.value })}>
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} hr{n > 1 ? 's' : ''}</option>)}
          </select>
        </div>
        <p className="mute" style={{ marginBottom: 8 }}>Price: {inr(q.total)}{q.discount ? ` (${p.pricing.discount_percent}% off included)` : ''}</p>
        <button className="btn" disabled={busy} onClick={async () => {
          if (!f.name.trim()) return setMsg('Add the customer name.');
          if (f.phone.replace(/\D/g, '').slice(-10).length !== 10) return setMsg('Enter a valid 10-digit phone number.');
          if (await post({ action: 'offline', ...f })) setF({ ...f, name: '', phone: '' });
        }}>
          {busy ? <><span className="spin" />Adding…</> : 'Add booking'}
        </button>
      </div>
    </>
  );
}
