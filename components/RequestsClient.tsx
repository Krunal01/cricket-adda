'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { inr } from '@/lib/pricing';
import { addDays, fmtHour, pd, todayIST } from '@/lib/time';

const tag = (s: string) => <span className="tag">{s.replace('_', ' ')}</span>;

export default function RequestsClient({ time, events }: { time: any[]; events: any[] }) {
  const router = useRouter();
  const [msg, setMsg] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [fin, setFin] = useState<Record<string, { mode: string; amount: string }>>({});
  const [ev, setEv] = useState({ title: '', date: todayIST(), start: '19', duration: '3' });
  const eventDates = Array.from({ length: 14 }, (_, i) => addDays(todayIST(), i));
  const fmtDate = (d: string) =>
    new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  async function call(key: string, url: string, body: any) {
    setMsg('');
    setBusyKey(key);
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json();
      if (!r.ok) setMsg(d.error); else router.refresh();
    } finally {
      setBusyKey(null);
    }
  }
  const req = (key: string, body: any) => call(key, '/api/admin/requests', body);

  return (
    <>
      {msg && <p className="err" style={{ marginTop: 10 }}>{msg}</p>}
      <h2>Time requests</h2>
      <div className="card" style={{ padding: '4px 14px' }}>
        {time.length === 0 && <p className="mute" style={{ padding: '10px 0' }}>No requests yet.</p>}
        {time.map((r) => (
          <div className="sched" key={r.id} style={{ display: 'block' }}>
            <b>{r.customers?.name}</b> · {r.sports?.name}<br />
            <span className="mute">{pd(r.business_date)}, {fmtHour(r.start_hour)} to {fmtHour(r.start_hour + r.duration_hours)} · {r.customers?.phone}{r.notes ? ` · ${r.notes}` : ''}</span>
            {r.status === 'pending'
              ? <div className="row nw" style={{ marginTop: 8 }}>
                  <button className="btn sm" disabled={busyKey !== null} onClick={() => req(`ta-${r.id}`, { action: 'time_approve', id: r.id })}>
                    {busyKey === `ta-${r.id}` ? <><span className="spin" />Approving…</> : `Approve ${inr(r.quote)}`}
                  </button>
                  <button className="btn sm bad" disabled={busyKey !== null} onClick={() => req(`tr-${r.id}`, { action: 'time_reject', id: r.id })}>
                    {busyKey === `tr-${r.id}` ? <><span className="spin" />Rejecting…</> : 'Reject'}
                  </button></div>
              : <p style={{ marginTop: 6 }}>{tag(r.status)}{r.quoted_amount ? ` ${inr(r.quoted_amount)}` : ''}</p>}
          </div>
        ))}
      </div>

      <h2>Event requests</h2>
      <div className="card" style={{ padding: '4px 14px' }}>
        {events.length === 0 && <p className="mute" style={{ padding: '10px 0' }}>No requests yet.</p>}
        {events.map((e) => {
          const f = fin[e.id] || { mode: 'online', amount: '' };
          return (
            <div className="sched" key={e.id} style={{ display: 'block' }}>
              <b>{e.type}</b> · {e.name} · {e.phone}<br />
              <span className="mute">{pd(e.event_date)}, {fmtHour(e.start_hour)} to {fmtHour(e.start_hour + e.hours)} · {e.guests || '-'} people{e.notes ? ` · ${e.notes}` : ''}</span>
              {e.status === 'pending' && (
                <div className="row nw" style={{ marginTop: 8 }}>
                  <button className="btn sm" disabled={busyKey !== null} onClick={() => req(`ea-${e.id}`, { action: 'event_accept', id: e.id })}>
                    {busyKey === `ea-${e.id}` ? <><span className="spin" />Accepting…</> : 'Accept'}
                  </button>
                  <button className="btn sm bad" disabled={busyKey !== null} onClick={() => req(`ed-${e.id}`, { action: 'event_decline', id: e.id })}>
                    {busyKey === `ed-${e.id}` ? <><span className="spin" />Declining…</> : 'Decline'}
                  </button></div>)}
              {e.status === 'accepted' && (
                <>
                  <p className="ok" style={{ margin: '8px 0 6px' }}>Accepted and customer notified. Call {e.phone} to agree the details and price, then record the payment.</p>
                  <div className="row nw">
                    <select value={f.mode} onChange={(x) => setFin({ ...fin, [e.id]: { ...f, mode: x.target.value } })}><option value="online">Online</option><option value="cash">Cash</option></select>
                    <input type="number" placeholder="Final amount (₹)" value={f.amount} style={{ margin: 0 }} onChange={(x) => setFin({ ...fin, [e.id]: { ...f, amount: x.target.value } })} />
                  </div>
                  <button className="btn" style={{ marginTop: 8 }} disabled={busyKey !== null} onClick={() => req(`ef-${e.id}`, { action: 'event_finalize', id: e.id, mode: f.mode, amount: f.amount })}>
                    {busyKey === `ef-${e.id}` ? <><span className="spin" />Finalizing…</> : 'Finalize and notify customer'}
                  </button>
                </>)}
              {!['pending', 'accepted'].includes(e.status) && <p style={{ marginTop: 6 }}>{tag(e.status)}{e.amount ? ` ${inr(e.amount)}` : ''}</p>}
            </div>
          );
        })}
      </div>

      <h2>Create an event</h2>
      <div className="card">
        <input placeholder="Event name" value={ev.title} onChange={(x) => setEv({ ...ev, title: x.target.value })} />
        <select value={ev.date} onChange={(x) => setEv({ ...ev, date: x.target.value })}>
          {eventDates.map((d) => <option key={d} value={d}>{fmtDate(d)}</option>)}
        </select>
        <div className="row nw">
          <select value={ev.start} onChange={(x) => setEv({ ...ev, start: x.target.value })}>{Array.from({ length: 19 }, (_, i) => i + 6).map((h) => <option key={h} value={h}>{fmtHour(h)}</option>)}</select>
          <select value={ev.duration} onChange={(x) => setEv({ ...ev, duration: x.target.value })}>{[1, 2, 3, 4, 5, 6, 8].map((n) => <option key={n} value={n}>{n} hrs</option>)}</select>
        </div>
        <button className="btn" disabled={busyKey !== null} onClick={() => ev.title ? call('ev-create', '/api/admin/schedule', { action: 'block', date: ev.date, start: ev.start, duration: ev.duration, title: ev.title }) : setMsg('Add an event name.')}>
          {busyKey === 'ev-create' ? <><span className="spin" />Creating…</> : 'Create and block those hours'}
        </button>
      </div>
    </>
  );
}
