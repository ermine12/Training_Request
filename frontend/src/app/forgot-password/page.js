'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { handleFetch } from '@/lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    
    try {
      const data = await handleFetch('/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setMessage(data.message || 'If an account with that email exists, a reset link has been sent.');
    } catch (err) {
      setError(err.message || 'An error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1121] overflow-hidden font-sans">
      {/* Background orbs */}
      <div className="absolute top-[-15%] right-[-10%] w-[55%] h-[55%] rounded-full bg-gradient-to-br from-[#C9A84C]/10 to-transparent blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-gradient-to-tr from-blue-900/15 to-transparent blur-[120px] pointer-events-none" />

      {/* Main card */}
      <div className="relative z-10 w-full max-w-md mx-6 rounded-[24px] p-10 overflow-hidden border border-white/10 shadow-[0_0_60px_rgba(0,0,0,0.5)]" style={{ background: 'rgba(15,23,42,0.85)', backdropFilter: 'blur(40px)' }}>
        
        <div className="flex justify-center mb-8">
          <Link href="/">
            <Image src="/logo-transparent.png" alt="SSGI" width={200} height={60} className="object-contain" style={{ height: '60px' }} />
          </Link>
        </div>

        <h2 className="text-[26px] font-black text-white text-center mb-2">Reset Password</h2>
        <p className="text-[13px] text-white/40 text-center mb-8">
          Enter your email address and we'll send you a link to reset your password.
        </p>

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-[13px] font-semibold text-red-400">
            {error}
          </div>
        )}

        {message ? (
          <div className="text-center">
            <div className="mb-6 rounded-xl border border-green-500/25 bg-green-500/10 px-4 py-6 text-[14px] font-medium text-green-400">
              {message}
            </div>
            <Link href="/login" className="inline-block px-8 py-3 rounded-xl font-extrabold text-[13px] uppercase tracking-[2px] text-black transition-all" style={{ background: 'linear-gradient(135deg, #C9A84C, #f0d080)' }}>
              Return to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-[10px] font-extrabold text-white/35 uppercase tracking-[2px] mb-2">Email Address</label>
              <input
                type="email" required
                value={email} onChange={(e) => setEmail(e.target.value)}
                className="w-full text-white text-[14px] px-5 py-4 rounded-xl outline-none transition-all"
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)' }}
                onFocus={e => e.target.style.borderColor = '#C9A84C'}
                onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.09)'}
                placeholder="you@organization.gov"
              />
            </div>
            <div className="pt-2">
              <button type="submit" disabled={loading}
                className="w-full py-4 rounded-xl font-extrabold text-[13px] uppercase tracking-[2px] text-black transition-all disabled:opacity-50"
                style={{ background: loading ? 'rgba(201,168,76,0.6)' : 'linear-gradient(135deg, #C9A84C, #f0d080)' }}>
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>
            </div>
          </form>
        )}

        <div className="mt-8 text-center">
          <Link href="/login" className="text-[12px] text-white/30 hover:text-white transition-colors">
            Remembered your password? <span className="font-bold" style={{ color: '#C9A84C' }}>Sign In</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
