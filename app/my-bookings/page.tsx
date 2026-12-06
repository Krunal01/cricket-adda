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

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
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
    ctx.fillText(`${b.sports?.name || 'Slot'} · ${b.business_date} · ${timeText}`, 48, 174);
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
    ctx.fillText('Show this code at the turf. It works once.', 48, 405);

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
        <h2 style={{ marginTop: 0 }}>My Bookings</h2>
        <p className="mute" style={{ marginBottom: 12 }}>Enter your 10-digit phone number to view your bookings.</p>
        <form onSubmit={search}>
          <input
            placeholder="Phone number"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            autoComplete="tel"
          />
          <button className="btn" type="submit" disabled={loading}>
            {loading ? 'Searching…' : 'Find bookings'}
          </button>
        </form>
        {err && <p className="err" style={{ marginTop: 10 }}>{err}</p>}
      </div>

      {bookings !== null && (
        <div style={{ marginTop: 14 }}>
          {bookings.length === 0 ? (
            <div className="card">
              <p className="mute" style={{ margin: 0 }}>No bookings found for this phone number.</p>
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
              const isConfirmed = b.status === 'confirmed' || b.status === 'used';

              return (
                <div className="card" key={b.id} style={{ marginTop: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <b>{b.sports?.name || 'Slot'} · {b.business_date}</b>
                    <span className="tag">{b.status}</span>
                  </div>
                  <p className="mute" style={{ margin: '6px 0' }}>
                    {timeText} · {inr(b.amount)}
                  </p>
                  {isConfirmed && b.code && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                      <span style={{ fontFamily: 'monospace', fontSize: 18, fontWeight: 700, color: 'var(--lime)' }}>
                        {b.code}
                      </span>
                      <div className="row" style={{ gap: 8 }}>
                        <a className="btn sm alt" href={`/booking/${b.id}`}>View</a>
                        <button type="button" className="btn sm alt" onClick={() => downloadSlip(b)}>
                          Download slip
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
