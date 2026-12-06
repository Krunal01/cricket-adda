'use client';
import { useState } from 'react';
import Footer from '@/components/Footer';
import { inr } from '@/lib/pricing';
import { range } from '@/lib/time';

export default function MyBookings() {
  const [phone, setPhone] = useState('');
  const [bookings, setBookings] = useState<any[] | null>(null);
  const [customer, setCustomer] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyCode = async (b: any) => {
    if (!b?.code) return;
    try {
      await navigator.clipboard.writeText(b.code);
      setCopiedId(b.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch { }
  };

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) {
      setErr('Please enter your phone number.');
      return;
    }
    const clean = phone.replace(/\D/g, '').slice(-10);
    if (clean.length !== 10) {
      setErr('Enter a valid 10-digit phone number.');
      return;
    }
    setErr('');
    setLoading(true);
    try {
      const r = await fetch(`/api/my-bookings?phone=${clean}`);
      const d = await r.json();
      if (!r.ok) {
        setErr(d.error || 'Could not fetch bookings.');
        setBookings(null);
      } else {
        setCustomer(d.customer || '');
        setBookings(d.bookings || []);
      }
    } catch {
      setErr('Something went wrong. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const downloadSlip = (b: any) => {
    if (!b?.code) return;
    const hour = Number(
      new Date(b.start_at).toLocaleString('en-GB', {
        hour: '2-digit',
        hour12: false,
        timeZone: 'Asia/Kolkata',
      })
    );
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

  return (
    <div className="wrap">
      <div className="top" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <a className="brand" href="/" style={{ textDecoration: 'none' }}>Cricket Adda Turf</a>
        <a className="btn sm alt" href="/">Book slot</a>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <a href="/" aria-label="Back to homepage" title="Back to homepage" style={{ display: 'inline-flex', color: 'var(--lime)' }}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </a>
          <h2 style={{ margin: 0 }}>My Bookings</h2>
        </div>
        <p className="mute" style={{ marginBottom: 12 }}>Enter your 10-digit phone number to view your bookings.</p>
        <form onSubmit={search}>
          <input
            placeholder="Phone number"
            inputMode="tel"
            autoFocus
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (err) setErr('');
            }}
            autoComplete="tel"
          />
          <button className="btn" type="submit" disabled={loading}>
            {loading ? <><span className="spin" />Searching…</> : 'Find bookings'}
          </button>
        </form>
        {err && <p className="err" style={{ marginTop: 10 }}>{err}</p>}
      </div>

      {bookings !== null && (
        <div style={{ marginTop: 14 }}>
          {bookings.length === 0 ? (
            <div className="card">
              <p className="mute" style={{ margin: 0 }}>No upcoming slots are booked with this phone number.</p>
            </div>
          ) : (
            bookings.map((b) => {
              const hour = Number(
                new Date(b.start_at).toLocaleString('en-GB', {
                  hour: '2-digit',
                  hour12: false,
                  timeZone: 'Asia/Kolkata',
                })
              );
              const timeText = range(hour < 6 ? hour + 24 : hour, b.duration_hours);
              const dateText = new Date(`${b.business_date}T00:00:00`).toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              });
              const isConfirmed = b.status === 'confirmed' || b.status === 'used';

              return (
                <div className="card" key={b.id} style={{ marginTop: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <b>{b.sports?.name || 'Slot'} · {dateText}</b>
                    <span className="tag">{b.status}</span>
                  </div>
                  <p className="mute" style={{ margin: '6px 0' }}>
                    Time: {timeText} · {inr(b.amount)}
                  </p>
                  {isConfirmed && b.code && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                      <span style={{ fontFamily: 'monospace', fontSize: 18, fontWeight: 700, color: 'var(--lime)' }}>
                        {b.code}
                      </span>
                      <div className="row" style={{ gap: 8 }}>
                        <button
                          type="button"
                          className="btn sm alt icon-btn"
                          onClick={() => copyCode(b)}
                          aria-label="Copy code"
                          title={copiedId === b.id ? 'Copied!' : 'Copy code'}
                        >
                          {copiedId === b.id ? (
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          ) : (
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                            </svg>
                          )}
                        </button>
                        <a
                          className="btn sm alt icon-btn"
                          href={`/booking/${b.id}`}
                          aria-label="View booking"
                          title="View booking"
                        >
                          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        </a>
                        <button
                          type="button"
                          className="btn sm alt icon-btn"
                          onClick={() => downloadSlip(b)}
                          aria-label="Download slip"
                          title="Download slip"
                        >
                          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" y1="15" x2="12" y2="3" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      <Footer />
    </div>
  );
}
