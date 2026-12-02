import Razorpay from 'razorpay';
export const rzp = () => new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID!, key_secret: process.env.RAZORPAY_KEY_SECRET! });

// Payment link for approved time requests and events. Razorpay needs expiry at least 15 minutes ahead.
export async function payLink(o: { amount: number; ref: string; desc: string; name: string; phone: string; expireMin: number; callback: string }) {
  const r: any = await (rzp() as any).paymentLink.create({
    amount: o.amount * 100, currency: 'INR', accept_partial: false, reference_id: o.ref, description: o.desc,
    customer: { name: o.name, contact: '+91' + o.phone }, notify: { sms: false, email: false }, reminder_enable: false,
    expire_by: Math.floor(Date.now() / 1000) + Math.max(20, o.expireMin) * 60, callback_url: o.callback, callback_method: 'get',
  });
  return { id: r.id as string, url: r.short_url as string };
}
