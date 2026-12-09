export default function Footer() {
  return (
    <div className="foot">
      <b>Cricket Adda Turf</b>
      <p>Opp. Kosamba Talav, Station Road, Juna Kosamba<br />Open every day, 6 PM to 1 AM · <a href="/policies" style={{ textDecoration: 'underline' }}>Services &amp; Policies</a></p>
      <div className="row foot-actions">
        <a className="btn sm" href="tel:+917016192993">Call 7016192993</a>
        <div className="foot-icons">
          <a className="btn sm alt icon-btn" href="https://wa.me/917016192993" aria-label="WhatsApp" title="WhatsApp">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
              <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.81 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.93-4.36-.14-.19-1.18-1.57-1.18-3s.75-2.13 1.01-2.42c.27-.29.58-.36.77-.36h.56c.18 0 .42-.07.66.5.24.58.83 2.02.9 2.17.07.15.12.32.02.51-.1.19-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.29.76 1.25 1.63 2.03 1.12 1 2.06 1.31 2.36 1.46.29.15.46.12.63-.07.17-.19.73-.85.92-1.14.19-.29.39-.24.65-.15.27.1 1.69.8 1.98.94.29.15.48.22.55.34.07.12.07.7-.17 1.38z" />
            </svg>
          </a>
          <a className="btn sm alt icon-btn" href="https://www.instagram.com/cricket.adda.kosamba" aria-label="Instagram" title="Instagram">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
            </svg>
          </a>
        </div>
      </div>
      <p className="mute" style={{ fontSize: 12, marginTop: 14, marginBottom: 0 }}>
        © 2026 Cricket Adda Turf • Operated by Darsot Developers, Kosamba, Gujarat. <br /> All rights reserved.
      </p>
    </div>
  );
}
