'use client';
import { createBrowserClient } from '@supabase/ssr';
export default function SignOut() {
  return (
    <button className="btn sm alt" onClick={async () => {
      await createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!).auth.signOut();
      location.href = '/admin/login';
    }}>Sign out</button>
  );
}
