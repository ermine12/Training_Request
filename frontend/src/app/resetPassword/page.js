'use client';

import { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { handleFetch } from '@/lib/api';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token');
  
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      setError('Invalid or missing reset token.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setError('');
    setMessage('');
    setLoading(true);
    
    try {
      const data = await handleFetch('/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, new_password: password }),
      });
      setMessage(data.message || 'Password has been reset successfully.');
      setTimeout(() => router.push('/login'), 3000);
    } catch (err) {
      setError(err.message || 'An error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1121] overflow-hidden font-sans">
      <div className="absolute top-[-15%] right-[-10%] w-[55%] h-[55%] rounded-full bg-gradient-to-br from-[#C9A84C]/10 to-transparent blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-gradient-to-tr from-blue-900/15 to-transparent blur-[120px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-md mx-6 rounded-[24px] p-10 overflow-hidden border border-white/10 shadow-[0_0_60px_rgba(0,0,0,0.5)]" style={{ background: 'rgba(15,23,42,0.85)', backdropFilter: 'blur(40px)' }}>
        
        <div className="flex justify-center mb-8">
          <Link href="/">
            <Image src="/logo-transparent.png" alt="SSGI" width={200} height={60} className="object-contain" style={{ height: '60px' }} />
          </Link>
        </div>

        <h2 className="text-[26px] font-black text-white text-center mb-2">Create New Password</h2>
        <p className="text-[13px] text-white/40 text-center mb-8">
          Please enter your new password below.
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
            <p className="text-[13px] text-white/50">Redirecting to login...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-[10px] font-extrabold text-white/35 uppercase tracking-[2px] mb-2">New Password</label>
              <input
                type="password" required
                value={password} onChange={(e) => setPassword(e.target.value)}
                className="w-full text-white text-[14px] px-5 py-4 rounded-xl outline-none transition-all"
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)' }}
                placeholder="••••••••"
              />
            </div>
            <div>
              <label className="block text-[10px] font-extrabold text-white/35 uppercase tracking-[2px] mb-2">Confirm Password</label>
              <input
                type="password" required
                value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full text-white text-[14px] px-5 py-4 rounded-xl outline-none transition-all"
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)' }}
                placeholder="••••••••"
              />
            </div>
            <div className="pt-2">
              <button type="submit" disabled={loading}
                className="w-full py-4 rounded-xl font-extrabold text-[13px] uppercase tracking-[2px] text-black transition-all disabled:opacity-50"
                style={{ background: loading ? 'rgba(201,168,76,0.6)' : 'linear-gradient(135deg, #C9A84C, #f0d080)' }}>
                {loading ? 'Resetting...' : 'Reset Password'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="fixed inset-0 flex items-center justify-center bg-[#0B1121]">
        <div className="w-10 h-10 border-[3px] border-[#C9A84C]/20 border-t-[#C9A84C] rounded-full animate-spin" />
      </div>
    }>
      <ResetPasswordForm />
    </Suspense>
  );
}
