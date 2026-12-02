import { db } from './supabase';
import type { Pricing } from './pricing';
export type Hours = { open: number; close: number; max_days_ahead: number; hold_minutes: number; request_hold_minutes: number; event_hold_hours: number };
export async function getSettings() {
  const { data } = await db().from('settings').select('key,value');
  const m: any = {};
  data?.forEach((r) => (m[r.key] = r.value));
  return { pricing: m.pricing as Pricing, hours: m.hours as Hours };
}
