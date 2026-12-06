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

  const downloadSlip = () => {
    if (!b?.code) return;
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 460;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#07140d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#9ce800';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

    ctx.fillStyle = '#9ce800';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('Cricket Adda Turf', 48, 72);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('Booking Confirmed', 48, 128);

    ctx.fillStyle = '#c5d6cb';
    ctx.font = '22px sans-serif';
    const timeText = range(hour < 6 ? hour + 24 : hour, b.duration_hours);
    const dateText = new Date(`${b.business_date}T00:00:00`).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    ctx.fillText(`${b.sports?.name || 'Slot'} · ${dateText} · Time: ${timeText}`, 48, 174);
    ctx.fillText(`Amount Paid: ${inr(b.amount)}`, 48, 210);

    ctx.fillStyle = '#0f2619';
    ctx.fillRect(48, 245, canvas.width - 96, 110);
    ctx.strokeStyle = '#2d5a3f';
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 245, canvas.width - 96, 110);

    ctx.fillStyle = '#9ce800';
    ctx.font = 'bold 54px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(b.code, canvas.width / 2, 318);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#9fb3a7';
    ctx.font = '18px sans-serif';
    ctx.fillText('Show this code at the turf. It works once.', 48, 395);
    ctx.font = '15px sans-serif';
    ctx.fillText('Note: This slot is not valid after the booking date and time.', 48, 422);

    const link = document.createElement('a');
    link.download = `cricket-adda-${b.code}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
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
            <p className="mute">
              {b.sports?.name}, {new Date(`${b.business_date}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}, Time: {range(hour < 6 ? hour + 24 : hour, b.duration_hours)} · {inr(b.amount)} paid
            </p>
            <div className="code">{b.code}</div>
            <div className="row" style={{ marginTop: 10 }}>
              <button type="button" className="btn sm alt" onClick={copyCode}>
                {copied ? 'Copied!' : 'Copy code'}
              </button>
              <button type="button" className="btn sm alt" onClick={downloadSlip}>
                Download slip
              </button>
            </div>
            <p className="mute">Show this code at the turf. It works once. Take a screenshot to keep it.</p>
            <p className="mute" style={{ fontSize: 12, marginTop: 4 }}>Note: This slot is not valid after the booking date and time.</p>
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
