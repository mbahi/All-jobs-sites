'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '../../lib/supabaseClient.js';

const inputStyle = { padding: '10px 12px', borderRadius: 6, border: '1px solid #333', background: '#1a1d23', color: '#e6e8eb', width: '100%' };
const buttonStyle = { padding: '10px 12px', borderRadius: 6, border: 'none', background: '#4f7cff', color: '#fff', cursor: 'pointer' };

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('signin');
  const [status, setStatus] = useState(null);
  const router = useRouter();

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus(null);
    const supabase = createClient();
    const { error } = mode === 'signin'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });
    if (error) { setStatus(error.message); return; }
    if (mode === 'signup') { setStatus('Check your email to confirm your account, then sign in.'); return; }
    router.push('/dashboard');
    router.refresh();
  }

  return (
    <div style={{ maxWidth: 360, margin: '80px auto', padding: 24 }}>
      <h1 style={{ fontSize: 20, marginBottom: 24 }}>Job Match NG</h1>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required style={inputStyle} />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required style={inputStyle} />
        <button type="submit" style={buttonStyle}>{mode === 'signin' ? 'Sign in' : 'Sign up'}</button>
      </form>
      <button onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')} style={{ marginTop: 12, background: 'none', border: '1px solid #333', color: '#9aa1ac', padding: '8px 12px', borderRadius: 6, cursor: 'pointer' }}>
        {mode === 'signin' ? 'Need an account? Sign up' : 'Already have an account? Sign in'}
      </button>
      {status && <p style={{ marginTop: 16, color: '#9aa1ac' }}>{status}</p>}
    </div>
  );
}
