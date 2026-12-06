import { db } from './supabase';
import type { Pricing } from './pricing';
export type Hours = { open: number; close: number; max_days_ahead: number; hold_minutes: number; request_hold_minutes: number; event_hold_hours: number };
export async function getSettings() {
  const { data, error } = await db().from('settings').select('key,value');
  if (error) throw new Error(`Supabase settings error: ${error.message}`);
  console.log(error);
  const m: any = {};
  data?.forEach((r) => (m[r.key] = r.value));
  if (!m.hours || !m.pricing) throw new Error(`Settings rows missing (found keys: ${Object.keys(m).join(', ') || 'none'})`);
  return { pricing: m.pricing as Pricing, hours: m.hours as Hours };
}
