'use client';
import { useState } from 'react';
import { inr } from '@/lib/pricing';
import { range } from '@/lib/time';

export default function CodeCheck() {
  const [code, setCode] = useState('');
  const [b, setB] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [ok, setOk] = useState(false);

  async function call(action: 'find' | 'confirm') {
    setMsg(''); setOk(false);
    const r = await fetch('/api/admin/code', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, code }) });
    const d = await r.json();
    if (!r.ok) { setMsg(d.error); if (action === 'find') setB(null); return; }
    setB(d.booking);
    if (action === 'confirm') { setOk(true); setMsg('Confirmed. Ready to play.'); setCode(''); }
  }
  const today = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
  const h = b ? Number(new Date(b.start_at).toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' })) : 0;

  return (
    <>
      <div className="row nw">
        <input placeholder="Booking code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} style={{ margin: 0, textTransform: 'uppercase' }} />
        <button className="btn sm" style={{ flex: 'none' }} onClick={() => call('find')}>Find</button>
      </div>
      {msg && <p className={ok ? 'ok' : 'err'} style={{ marginTop: 8 }}>{msg}</p>}
      {b && (
        <div className="card" style={{ marginTop: 10 }}>
          <div className="kv"><span>{b.customers?.name || 'Walk-in'}</span><span>{b.customers?.phone}</span></div>
          <div className="kv"><span>{b.sports?.name}</span><span>{b.business_date}</span></div>
          <div className="kv"><span>{range(h < 6 ? h + 24 : h, b.duration_hours)} ({b.duration_hours} hr)</span><span>{inr(b.amount)}</span></div>
          <div className="kv"><span className="mute">{b.payment_method === 'razorpay' ? 'Paid online' : `Paid at turf (${b.payment_method})`}</span>
            <span className={b.status === 'confirmed' ? 'ok' : 'err'}>{b.status === 'confirmed' ? (b.business_date === today ? 'Valid, ready to play' : 'Valid, but for another date') : b.status === 'used' ? 'Already used' : b.status}</span></div>
          {b.status === 'confirmed' && <button className="btn" style={{ marginTop: 8 }} onClick={() => call('confirm')}>Confirm, ready to play</button>}
        </div>
      )}
    </>
  );
}
