import Footer from '@/components/Footer';

export default function Policies() {
  return (
    <div className="wrap">
      <div className="top" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <a className="brand" href="/" style={{ textDecoration: 'none' }}>Cricket Adda Turf</a>
        <a className="btn sm alt" href="/">Book slot</a>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h2 style={{ marginTop: 0 }}>About Us</h2>
        <p className="mute">
          Cricket Adda Turf is a sports turf facility located in Juna Kosamba, Gujarat. We provide online hourly turf slot bookings for Box Cricket and Football, as well as private event bookings for birthdays, tournaments, and corporate matches.
        </p>
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <h2 style={{ marginTop: 0 }}>Pricing &amp; Services</h2>
        <ul className="mute" style={{ paddingLeft: 18, lineHeight: 1.7 }}>
          <li><b>Night / Prime Hours (6 PM – 1 AM):</b> ₹1,000 per hour (Cricket or Football)</li>
          <li><b>Daytime Hours (6 AM – 6 PM, on request):</b> ₹800 per hour</li>
          <li><b>Long-Session Discount:</b> 10% off on bookings of 2 hours or more</li>
          <li><b>Private Events &amp; Tournaments:</b> Custom pricing agreed upon confirmation</li>
        </ul>
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <h2 style={{ marginTop: 0 }}>Refund &amp; Cancellation Policy</h2>
        <ul className="mute" style={{ paddingLeft: 18, lineHeight: 1.7 }}>
          <li>Once a slot is confirmed, it is reserved exclusively for the customer.</li>
          <li>If a payment is captured after a temporary hold expires and the slot has already been taken, the full amount is automatically refunded to the original payment method.</li>
          <li>For cancellations or rain/weather rescheduling requests, please contact us at <b>7016192993</b> prior to your slot time. Approved refunds are processed within 5–7 business days.</li>
        </ul>
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <h2 style={{ marginTop: 0 }}>Shipping &amp; Delivery Policy</h2>
        <p className="mute">
          Cricket Adda Turf offers online turf slot bookings and does not sell or ship any physical products. Upon successful payment, your booking confirmation and one-time entry code are delivered immediately on screen and via WhatsApp/SMS.
        </p>
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <h2 style={{ marginTop: 0 }}>Terms &amp; Conditions</h2>
        <ul className="mute" style={{ paddingLeft: 18, lineHeight: 1.7 }}>
          <li>Bookings are valid only for the selected date, sport, and time slot.</li>
          <li>The one-time booking code must be presented at the turf before play begins.</li>
          <li>Players are expected to follow turf safety rules and vacate the pitch on time at the end of their booked slot.</li>
        </ul>
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <h2 style={{ marginTop: 0 }}>Privacy Policy</h2>
        <p className="mute">
          We collect only your name and phone number to process your booking, generate your one-time entry code, and send booking confirmations or updates via WhatsApp/SMS. All online payments are processed securely by Razorpay. We do not sell or share your personal data with third parties.
        </p>
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <h2 style={{ marginTop: 0 }}>Contact Us</h2>
        <p className="mute" style={{ lineHeight: 1.7 }}>
          <b>Business Name:</b> Cricket Adda Turf<br />
          <b>Address:</b> Opp. Kosamba Talav, Station Road, Juna Kosamba, Gujarat<br />
          <b>Phone / WhatsApp:</b> +91 7016192993<br />
          <b>Hours:</b> Open every day, 6:00 PM to 1:00 AM
        </p>
      </div>

      <Footer />
    </div>
  );
}
