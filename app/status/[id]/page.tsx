'use client';
import { useEffect, useState } from 'react';
import Footer from '@/components/Footer';
import { inr } from '@/lib/pricing';
import { fmtHour, pd } from '@/lib/time';

const WAITING = ['pending', 'accepted', 'approved', 'awaiting_payment'];

export default function Status({ params }: { params: { id: string } }) {
  const [d, setD] = useState<any>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (d && !WAITING.includes(d.status)) return;
    const t = setTimeout(async () => { const r = await fetch(`/api/status/${params.id}`); if (r.ok) setD(await r.json()); setN((x) => x + 1); }, n === 0 ? 0 : 5000);
    return () => clearTimeout(t);
  }, [n, d, params.id]);

  const isEvent = d?.kind === 'event';
  const start = d ? (isEvent ? d.start_hour : d.start_hour) : 0;
  const dur = d ? (isEvent ? d.hours : d.duration_hours) : 0;
  const what = d ? (isEvent ? `${d.type}` : d.sport) : '';
  const date = d ? pd(isEvent ? d.event_date : d.business_date) : '';
  const lines: Record<string, [string, string]> = isEvent ? {
    pending: ['Event request received', 'We will review it and message you soon.'],
    accepted: ['Request accepted', 'We will contact you on the number you gave to discuss everything about the event and the pricing.'],
    declined: ['Sorry, we cannot host this event', 'You can send a request for another date or call us on 7016192993.'],
    awaiting_payment: ['Your event is ready for payment', `Amount: ${inr(d?.amount || 0)}. Pay with the button below to confirm.`],
    confirmed: ['Your event is confirmed', d?.payment_mode === 'cash' ? 'Please pay in cash at the turf.' : 'Payment received. See you at Cricket Adda!'],
  } : {
    pending: ['Request received', 'We will check availability. You pay only after we approve.'],
    approved: ['Approved! Please pay to confirm', `Amount: ${inr(d?.quoted_amount || 0)}. The slot is held for a limited time.`],
    rejected: ['Sorry, we cannot offer that time', 'You can send a request for another time or call us on 7016192993.'],
    paid: ['Booking confirmed', 'Show the code below at the turf. It works once.'],
  };
  const [title, text] = d ? lines[d.status] || ['Request', ''] : ['', ''];

  return (
    <div className="wrap">
      <div className="top"><a className="brand" href="/" style={{ textDecoration: 'none' }}>Cricket Adda Turf</a></div>
      <div className="card" style={{ marginTop: 14 }}>
        {!d && <p className="mute">Loading…</p>}
        {d && (
          <>
            <h2 style={{ marginTop: 0 }}>{title}</h2>
            <p className="mute">{what}, {date}, {fmtHour(start)} to {fmtHour(start + dur)}{isEvent && d.guests ? ` · ${d.guests} people` : ''}</p>
            <p style={{ margin: '10px 0' }}>{text}</p>
            {d.code && <div className="code">{d.code}</div>}
            {d.payment_link && (d.status === 'approved' || d.status === 'awaiting_payment') && <a className="btn" href={d.payment_link}>Pay now</a>}
          </>
        )}
      </div>
      <Footer />
    </div>
  );
}
