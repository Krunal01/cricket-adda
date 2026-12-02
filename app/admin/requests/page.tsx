import AdminTabs from '@/components/AdminTabs';
import RequestsClient from '@/components/RequestsClient';
import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/supabase';
import { getSettings } from '@/lib/settings';
import { quote } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

export default async function Requests() {
  const a = await requireAdmin();
  const sb = db();
  const { pricing } = await getSettings();
  const [{ data: t }, { data: e }] = await Promise.all([
    sb.from('time_requests').select('id,status,business_date,start_hour,duration_hours,notes,quoted_amount,customers(name,phone),sports(name)').order('created_at', { ascending: false }).limit(40),
    sb.from('event_requests').select('id,status,name,phone,type,event_date,start_hour,hours,guests,notes,amount').order('created_at', { ascending: false }).limit(40),
  ]);
  const time = (t || []).map((r: any) => ({ ...r, quote: quote(pricing, r.start_hour, r.duration_hours).total }));
  return (
    <div className="wrap">
      <AdminTabs role={a.role} active="/admin/requests" />
      <RequestsClient time={time} events={e || []} />
    </div>
  );
}
