import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { db } from './supabase';

export function sb() {
  const c = cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => c.getAll(),
      setAll: (list) => { try { list.forEach(({ name, value, options }) => c.set(name, value, options)); } catch {} },
    },
  });
}
export async function getAdmin() {
  const { data } = await sb().auth.getUser();
  if (!data.user) return null;
  const { data: a } = await db().from('admin_users').select('id,name,role').eq('id', data.user.id).maybeSingle();
  return a as { id: string; name: string; role: 'owner' | 'staff' } | null;
}
export async function requireAdmin(ownerOnly = false) {
  const a = await getAdmin();
  if (!a) redirect('/admin/login');
  if (ownerOnly && a.role !== 'owner') redirect('/admin');
  return a;
}
