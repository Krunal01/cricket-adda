// Everything runs on Indian time. Hour 24 means 12 AM, hour 25 means 1 AM of the next day (same business date).
export const IST = '+05:30';
export const slotStart = (date: string, h: number) => new Date(Date.parse(`${date}T00:00:00${IST}`) + h * 3600000);
export const fmtHour = (h: number) => { const x = h % 24; return `${((x + 11) % 12) + 1} ${x >= 12 ? 'PM' : 'AM'}`; };
export const range = (h: number, n: number) => `${fmtHour(h)} – ${fmtHour(h + n)}`;
export const todayIST = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
export const addDays = (d: string, n: number) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
export const dayLabel = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', timeZone: 'UTC' });
export const pd = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
