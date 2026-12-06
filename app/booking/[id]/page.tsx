'use client';
import { useEffect, useState } from 'react';
import Footer from '@/components/Footer';
import { inr } from '@/lib/pricing';
import { range } from '@/lib/time';

export default function Booking({ params }: { params: { id: string } }) {
  const [b, setB] = useState<any>(null);
  const [tries, setTries] = useState(0);
  const [copied, setCopied] = useState(false);

  const copyCode = async () => {
    if (!b?.code) return;
    try {
      await navigator.clipboard.writeText(b.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { }
  };

  // The code appears only after Razorpay confirms the payment to our server, so we check every few seconds.
  useEffect(() => {
    if (b && b.status !== 'held') return;
    const t = setTimeout(async () => {
      const r = await fetch(`/api/booking/${params.id}`);
      if (r.ok) setB(await r.json());
      setTries((n) => n + 1);
    }, tries === 0 ? 0 : 2500);
    return () => clearTimeout(t);
  }, [tries, b, params.id]);

  const hour = b ? Number(new Date(b.start_at).toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' })) : 0;
  const ok = b && (b.status === 'confirmed' || b.status === 'used');

  return (
    <div className="wrap">
      <div className="top"><a className="brand" href="/" style={{ textDecoration: 'none' }}>Cricket Adda Turf</a></div>
      <div className="card" style={{ marginTop: 14 }}>
        {!b && <p className="mute">Loading your booking…</p>}
        {b?.status === 'held' && (
          <>
            <h2 style={{ marginTop: 0 }}>Confirming your payment…</h2>
            <p className="mute">This takes a few seconds. Please keep this page open.</p>
            {tries > 30 && <p className="err" style={{ marginTop: 10 }}>This is taking longer than usual. If money was deducted, call us on 7016192993 and we will confirm your booking.</p>}
          </>
        )}
        {ok && (
          <>
            <h2 style={{ marginTop: 0 }}>Booking confirmed</h2>
            <p className="mute">{b.sports?.name}, {b.business_date}, {range(hour < 6 ? hour + 24 : hour, b.duration_hours)} · {inr(b.amount)} paid</p>
            <div className="code">{b.code}</div>
            <button type="button" className="btn sm alt" style={{ marginTop: 10 }} onClick={copyCode}>
              {copied ? 'Copied!' : 'Copy code'}
            </button>
            <p className="mute">Show this code at the turf. It works once. Take a screenshot to keep it.</p>
            {b.status === 'used' && <p className="err" style={{ marginTop: 8 }}>This code has already been used.</p>}
            <a className="btn" style={{ marginTop: 12 }} href="/">Return to homepage</a>
          </>
        )}
        {b && ['expired', 'cancelled', 'refunded'].includes(b.status) && (
          <><h2 style={{ marginTop: 0 }}>This booking is not active</h2><p className="mute">The slot was released. If you paid, the amount is refunded to your account. Call 7016192993 for help.</p><a className="btn" style={{ marginTop: 12 }} href="/">Book again</a></>
        )}
      </div>
      <Footer />
    </div>
  );
}
