'use client';
import Script from 'next/script';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Footer from '@/components/Footer';
import RequestForms from '@/components/RequestForms';
import { quote, inr, type Pricing } from '@/lib/pricing';
import { range, todayIST, addDays, dayLabel } from '@/lib/time';

const SPORTS = [['Cricket', '/brand/cricket-ball.webp'], ['Football', '/brand/football.webp']];

export default function Home() {
  const router = useRouter();
  const [sport, setSport] = useState('Cricket');
  const [date, setDate] = useState(todayIST());
  const [dur, setDur] = useState(1);
  const [start, setStart] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [slots, setSlots] = useState<{ h: number; free: boolean }[]>([]);
  const [pricing, setPricing] = useState<Pricing | null>(null);
  const [maxDays, setMaxDays] = useState(7);
  const [busy, setBusy] = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setStart(null);
    setSlotsLoading(true);
    fetch(`/api/availability?date=${date}&duration=${dur}`)
      .then(async (r) => {
        if (!r.ok) return null;
        return r.json();
      })
      .then((d) => {
        if (!d) return;
        setSlots(d.slots || []); setPricing(d.pricing); if (d.hours) setMaxDays(d.hours.max_days_ahead);
      })
      .catch(() => { })
      .finally(() => setSlotsLoading(false));
}, [date, dur, refreshKey]);

const q = pricing && start !== null ? quote(pricing, start, dur) : null;
const dates = Array.from({ length: maxDays }, (_, i) => addDays(todayIST(), i));
const ready = !!q && name.trim().length > 0 && phone.replace(/\D/g, '').length >= 10 && !busy;

async function pay() {
  setBusy(true); setMsg('');
  const res = await fetch('/api/book', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, phone, sport, date, start, duration: dur }) });
  const d = await res.json();
  if (!res.ok) { setMsg(d.error || 'Something went wrong.'); setBusy(false); if (res.status === 409) setRefreshKey((k) => k + 1); return; }
  const rz = new (window as any).Razorpay({
    key: d.key, amount: d.amount, currency: 'INR', order_id: d.order_id, name: 'Cricket Adda',
    description: `${sport}, ${date}`, prefill: { name: d.name, contact: d.phone }, theme: { color: '#6BDB00' },
    handler: () => router.push(`/booking/${d.booking_id}`),
    modal: { ondismiss: () => { setBusy(false); setMsg('Payment not completed. Your slot is held for a few minutes, so you can try again.'); } },
  });
  rz.open();
}

return (
  <div className="wrap">
    <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
    <div className="top" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div className="brand">Cricket Adda Turf</div>
      <div className="row" style={{ gap: 8, alignItems: 'center' }}>
        <button
          type="button"
          className="btn sm alt icon-btn"
          onClick={() => setRefreshKey((k) => k + 1)}
          disabled={slotsLoading}
          aria-label="Refresh slots"
          title="Refresh slots"
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={slotsLoading ? { animation: 'spin .7s linear infinite' } : undefined}
            aria-hidden="true"
          >
            <polyline points="23 4 23 10 17 10" />
            <polyline points="1 20 1 14 7 14" />
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
          </svg>
        </button>
        <a className="btn sm alt" href="/my-bookings">My Bookings</a>
      </div>
    </div>
    <div className="hero">
      <img className="hbg" alt="" src="/brand/hero.webp" srcSet="/brand/hero.webp 1080w, /brand/hero@2x.webp 2160w" sizes="100vw" />
      <img className="logo" alt="Cricket Adda" src="/brand/logo.webp" />
    </div>

    <div className="panel"><h1>Book your <span>slot</span></h1>
      <p style={{ margin: '6px 80px 0 0' }}>Open every day, 6 PM to 1 AM. One pitch, cricket or football.</p></div>

    <h2><img alt="" src="/brand/cricket-ball.webp" />Sport</h2>
    <div className="row nw">
      {SPORTS.map(([s, img]) => (
        <button key={s} className={`chip sp ${sport === s ? 'on' : ''}`} onClick={() => setSport(s)}>
          <img alt="" src={img} /><span>{s}<small>{pricing ? inr(pricing.night_rate) : '₹1,000'} per hour</small></span>
        </button>
      ))}
    </div>
    {pricing && <p className="mute" style={{ marginTop: 6 }}>Daytime hours are {inr(pricing.day_rate)} per hour. Book {pricing.discount_min_hours} hours or more and get {pricing.discount_percent}% off.</p>}

    <h2>Date</h2>
    <div className="dates">{dates.map((d) => (
      <button key={d} className={`chip ${date === d ? 'on' : ''}`} onClick={() => setDate(d)}>
        {slotsLoading && date === d ? <span className="spin" style={{ marginRight: 0 }} /> : <>{dayLabel(d).split(' ')[0]}<br />{dayLabel(d).split(' ')[1]}</>}
      </button>
    ))}</div>

    <h2>How long</h2>
    <div className="stepper">
      <button aria-label="Less time" onClick={() => setDur(Math.max(1, dur - 1))}>−</button>
      <b>{dur} hr{dur > 1 ? 's' : ''}</b>
      <button aria-label="More time" onClick={() => setDur(Math.min(5, dur + 1))}>+</button>
    </div>

    <h2>Pick a start time</h2>
    <div className="slots">{slots.map((s) => (
      <button key={s.h} className={`slot ${start === s.h ? 'on' : ''}`} disabled={!s.free} onClick={() => setStart(s.h)}>{range(s.h, dur)}</button>
    ))}</div>
    {slots.length === 0 && <p className="mute">No slots on this date.</p>}

    {q && (
      <div className="card" style={{ marginTop: 14 }}>
        <div className="kv"><span>{dur} hr × {sport}</span><span>{inr(q.subtotal)}</span></div>
        {q.discount > 0 && <div className="kv ok"><span>{pricing!.discount_percent}% long-session discount</span><span>− {inr(q.discount)}</span></div>}
        <div className="kv t"><span>Total</span><span>{inr(q.total)}</span></div>
      </div>
    )}

    <h2>Your details</h2>
    <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
    <input placeholder="Phone number" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
    <button className="btn" disabled={!ready} onClick={pay}>
      {busy ? <><span className="spin" />Processing…</> : q ? `Pay ${inr(q.total)}` : 'Pick a time to continue'}
    </button>
    {msg && <p className="err" style={{ marginTop: 8 }}>{msg}</p>}

    <RequestForms />
    <Footer />
  </div>
);
}
