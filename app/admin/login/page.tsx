'use client';
import { useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  async function go() {
    const s = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const { error } = await s.auth.signInWithPassword({ email, password });
    if (error) setMsg('Wrong email or password.'); else location.href = '/admin';
  }
  return (
    <div className="wrap">
      <div className="top"><div className="brand">Cricket Adda Admin</div></div>
      <div className="card" style={{ marginTop: 20 }}>
        <input placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} />
        <button className="btn" onClick={go}>Sign in</button>
        {msg && <p className="err" style={{ marginTop: 8 }}>{msg}</p>}
      </div>
    </div>
  );
}
