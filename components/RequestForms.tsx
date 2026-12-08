'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { fmtHour, todayIST } from '@/lib/time';

const DAY_HOURS = [...Array.from({ length: 12 }, (_, i) => i + 6), ...Array.from({ length: 6 }, (_, i) => i)];

export default function RequestForms() {
  const router = useRouter();
  const [f, setF] = useState<any>({ sport: 'Cricket', start: '8', duration: '1', etype: 'Birthday', time: '19:00', hours: '3' });
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });

  async function send(type: 'time' | 'event') {
    setBusy(true); setMsg('');
    const r = await fetch('/api/request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, ...f }) });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) return setMsg(d.error || 'Something went wrong.');
    router.push(`/status/${d.id}`);
  }
  const who = (<><input placeholder="Your name" value={f.name || ''} onChange={set('name')} /><input placeholder="Phone number" inputMode="tel" value={f.phone || ''} onChange={set('phone')} /></>);

  return (
    <>
      <h2>Plan an event</h2>
      <details className="card"><summary>Birthday, tournament or corporate event</summary>
        <p className="mute" style={{ margin: '8px 0' }}>Send a request. We will call you to agree the details and price.</p>
        <select value={f.etype} onChange={set('etype')}><option>Birthday</option><option>Tournament</option><option>Corporate</option><option>Other</option></select>
        {who}
        <input type="date" min={todayIST()} value={f.date || ''} onChange={set('date')} />
        <input type="time" value={f.time} onChange={set('time')} />
        <div className="row nw">
          <select value={f.hours} onChange={set('hours')}>{[1, 2, 3, 4, 5, 6, 8].map((n) => <option key={n} value={n}>{n} hours</option>)}</select>
          <input type="number" placeholder="People" value={f.guests || ''} onChange={set('guests')} />
        </div>
        <input placeholder="Anything else we should know?" value={f.notes || ''} onChange={set('notes')} />
        <button className="btn" disabled={busy} onClick={() => send('event')}>
          {busy ? <><span className="spin" />Sending…</> : 'Send event request'}
        </button>
      </details>

      <h2>Different time?</h2>
      <details className="card"><summary>Request a time outside 6 PM – 1 AM</summary>
        <p className="mute" style={{ margin: '8px 0' }}>We confirm first and you pay only after we approve.</p>
        <div className="row nw">
          <select value={f.sport} onChange={set('sport')}><option>Cricket</option><option>Football</option></select>
          <select value={f.duration} onChange={set('duration')}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} hr{n > 1 ? 's' : ''}</option>)}</select>
        </div>
        {who}
        <input type="date" min={todayIST()} value={f.date || ''} onChange={set('date')} />
        <select value={f.start} onChange={set('start')}>{DAY_HOURS.map((h) => <option key={h} value={h}>{fmtHour(h)}</option>)}</select>
        <button className="btn alt" disabled={busy} onClick={() => send('time')}>
          {busy ? <><span className="spin" />Sending…</> : 'Send request'}
        </button>
      </details>
      {msg && <p className="err" style={{ marginTop: 8 }}>{msg}</p>}
    </>
  );
}
