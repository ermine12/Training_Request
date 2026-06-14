'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { handleFetch } from '@/lib/api';
import { Suspense } from 'react';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [deactivated, setDeactivated] = useState(false);

  const nextUrl = searchParams.get('next');

  useEffect(() => {
    const reason = searchParams.get('reason');
    if (reason === 'deactivated') setDeactivated(true);
  }, [searchParams]);

  useEffect(() => {
    const reason = searchParams.get('reason');
    if (reason === 'deactivated') return;
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        router.push(payload.role === 'client' ? '/my-requests' : '/dashboard');
      } catch (e) {}
    }
  }, [router, searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await handleFetch('/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (data.token) {
        localStorage.setItem('token', data.token);
        let role = 'client';
        try { role = JSON.parse(atob(data.token.split('.')[1])).role; } catch {}
        if (role === 'client') {
          router.push(nextUrl || '/my-requests');
        } else {
          router.push('/dashboard');
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1121] overflow-hidden font-sans">

      {/* Animated background orbs */}
      <div className="absolute top-[-15%] right-[-10%] w-[55%] h-[55%] rounded-full bg-gradient-to-br from-[#C9A84C]/10 to-transparent blur-[130px] pointer-events-none animate-pulse" />
      <div className="absolute bottom-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-gradient-to-tr from-blue-900/15 to-transparent blur-[120px] pointer-events-none" />
      <div className="absolute top-[40%] left-[30%] w-[30%] h-[30%] rounded-full bg-[#C9A84C]/5 blur-[100px] pointer-events-none" />

      {/* Subtle grid */}
      <div className="absolute inset-0 opacity-[0.03]" style={{
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
        backgroundSize: '60px 60px'
      }} />

      {/* Main card */}
      <div className="relative z-10 flex w-full max-w-5xl mx-6 rounded-[28px] overflow-hidden border border-white/10 shadow-[0_0_80px_rgba(0,0,0,0.5)]" style={{ background: 'rgba(15,23,42,0.85)', backdropFilter: 'blur(40px)' }}>

        {/* ── LEFT PANEL ── */}
        <div className="hidden lg:flex flex-col justify-between w-[45%] p-14 relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #0B1121 0%, #0F172A 100%)', borderRight: '1px solid rgba(255,255,255,0.06)' }}>
          {/* Gold accent line */}
          <div className="absolute top-0 left-0 w-full h-[2px]" style={{ background: 'linear-gradient(90deg, transparent, #C9A84C, transparent)' }} />

          {/* Top: Logo */}
          <div>
            <Link href="/">
              <Image src="/logo-transparent.png" alt="SSGI" width={240} height={70} className="object-contain w-auto mb-10" style={{ height: '70px' }} />
            </Link>
            <h1 className="text-[40px] font-black leading-[1.1] tracking-[-1px] text-white mb-5">
              Welcome<br />
              <span className="text-white/30">back to</span><br />
              <span style={{ background: 'linear-gradient(90deg, #C9A84C, #f0d080)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                SSGI.
              </span>
            </h1>
            <p className="text-[14px] text-white/40 leading-relaxed max-w-[80%]">
              Sign in to browse programs, submit training requests, and track your applications in real time.
            </p>
          </div>

          {/* Bottom: Stats strip */}
          <div className="space-y-4">
            <div className="h-[1px] bg-white/8 w-full" />
            <div className="flex gap-8">
              {[['20+', 'Programs'], ['2,500+', 'Daily Visits'], ['4 yrs', 'Excellence']].map(([num, label]) => (
                <div key={label}>
                  <div className="text-[18px] font-black text-white">{num}</div>
                  <div className="text-[10px] text-white/30 uppercase tracking-[1.5px]">{label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Decorative satellite image */}
          <div className="absolute bottom-[20%] right-[-30px] opacity-5 pointer-events-none select-none">
            <Image src="https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=600&auto=format&fit=crop"
              alt="" width={300} height={300} className="rounded-2xl object-cover" />
          </div>
        </div>

        {/* ── RIGHT PANEL ── */}
        <div className="flex flex-col justify-center w-full lg:w-[55%] p-10 lg:p-14 overflow-y-auto">

          {/* Mobile logo */}
          <div className="lg:hidden mb-8 flex justify-center">
            <Link href="/">
              <Image src="/logo-transparent.png" alt="SSGI" width={200} height={60} className="object-contain" style={{ height: '60px' }} />
            </Link>
          </div>

          <div className="max-w-[400px] w-full mx-auto">
            <p className="text-[10px] font-extrabold tracking-[4px] uppercase mb-3" style={{ color: '#C9A84C' }}>Secure Access</p>
            <h2 className="text-[30px] font-black text-white tracking-[-0.5px] mb-2">Sign In</h2>
            <p className="text-[13px] text-white/35 mb-8">
              {nextUrl?.includes('/apply') ? 'Sign in to complete your training request.' : 'Enter your credentials to continue.'}
            </p>

            {/* Deactivation notice */}
            {deactivated && (
              <div className="mb-6 rounded-2xl border border-orange-500/25 bg-orange-500/8 px-5 py-4">
                <p className="text-[13px] font-bold text-orange-400 mb-1">⚠ Account Deactivated</p>
                <p className="text-[12px] text-orange-400/70">Your account has been deactivated. Please contact your administrator.</p>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="mb-6 rounded-2xl border border-red-500/25 bg-red-500/8 px-5 py-4 text-[13px] font-semibold text-red-400">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email */}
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

              {/* Password */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-[10px] font-extrabold text-white/35 uppercase tracking-[2px]">Password</label>
                  <Link href="/forgot-password" className="text-[11px] font-semibold transition-colors hover:opacity-80" style={{ color: '#C9A84C' }}>
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'} required
                    value={password} onChange={(e) => setPassword(e.target.value)}
                    className="w-full text-white text-[14px] px-5 py-4 pr-12 rounded-xl outline-none transition-all"
                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)' }}
                    onFocus={e => e.target.style.borderColor = '#C9A84C'}
                    onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.09)'}
                    placeholder="••••••••"
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors">
                    {showPassword
                      ? <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" /></svg>
                      : <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    }
                  </button>
                </div>
              </div>

              {/* Submit */}
              <div className="pt-2">
                <button type="submit" disabled={loading}
                  className="w-full py-4 rounded-xl font-extrabold text-[13px] uppercase tracking-[2px] text-black transition-all disabled:opacity-50 flex items-center justify-center gap-3"
                  style={{ background: loading ? 'rgba(201,168,76,0.6)' : 'linear-gradient(135deg, #C9A84C, #f0d080)', boxShadow: '0 4px 24px rgba(201,168,76,0.25)' }}>
                  {loading ? (
                    <><span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />Signing In...</>
                  ) : 'Sign In →'}
                </button>
              </div>
            </form>

            {/* Footer links */}
            <div className="mt-8 pt-6 text-center" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
              <p className="text-[13px] text-white/30">
                New client?{' '}
                <Link href="/register" className="font-bold transition-colors hover:opacity-80" style={{ color: '#C9A84C' }}>
                  Create Account
                </Link>
              </p>
              <Link href="/" className="inline-block mt-3 text-[11px] text-white/20 hover:text-white/40 transition-colors uppercase tracking-widest font-semibold">
                ← Back to Home
              </Link>
            </div>
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        input::placeholder { color: rgba(255,255,255,0.18); }
        input:-webkit-autofill { -webkit-box-shadow: 0 0 0 100px #18181c inset !important; -webkit-text-fill-color: white !important; }
      `}} />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="fixed inset-0 flex items-center justify-center bg-[#0B1121]">
        <div className="w-10 h-10 border-[3px] border-[#C9A84C]/20 border-t-[#C9A84C] rounded-full animate-spin" />
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
