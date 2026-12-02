import AdminTabs from '@/components/AdminTabs';
import SettingsClient from '@/components/SettingsClient';
import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/supabase';
import { getSettings } from '@/lib/settings';
import { todayIST } from '@/lib/time';

export const dynamic = 'force-dynamic';

export default async function Settings() {
  const a = await requireAdmin(true);
  const { pricing, hours } = await getSettings();
  const { data } = await db().from('date_overrides').select('*').gte('date', todayIST()).order('date');
  return (
    <div className="wrap">
      <AdminTabs role={a.role} active="/admin/settings" />
      <SettingsClient pricing={pricing} hours={hours} overrides={data || []} />
    </div>
  );
}
