export type Pricing = {
  day_rate: number; night_rate: number; night_from: number; day_from: number;
  discount_percent: number; discount_min_hours: number;
};
// Hours before night_from (and after midnight, before day_from) use the night rate; hours in between use the day rate.
export const hourRate = (p: Pricing, h: number) => (h >= p.night_from || h < p.day_from ? p.night_rate : p.day_rate);
export function quote(p: Pricing, startHour: number, hours: number) {
  let subtotal = 0;
  for (let k = startHour; k < startHour + hours; k++) subtotal += hourRate(p, k);
  const discount = hours >= p.discount_min_hours ? Math.round((subtotal * p.discount_percent) / 100) : 0;
  return { subtotal, discount, total: subtotal - discount };
}
export const inr = (n: number) => '₹' + n.toLocaleString('en-IN');
