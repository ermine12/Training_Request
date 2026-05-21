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
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Capture redirect params (e.g. ?next=/apply)
  const nextUrl = searchParams.get('next');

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
        
        // Parse the token to get the role
        let role = 'client';
        try {
          const payload = JSON.parse(atob(data.token.split('.')[1]));
          role = payload.role;
        } catch {}

        if (role === 'client') {
          // If there's a specific URL they were trying to reach, send them there
          if (nextUrl) {
            router.push(nextUrl);
          } else {
            router.push('/my-requests');
          }
        } else {
          // Staff, PMs, Directors go to the dashboard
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
    <div className="font-sans text-brand-navy antialiased min-h-screen bg-[#f8f9fa]">

      {/* ── Navigation Bar (same as landing page) ── */}
      <nav className="fixed w-full z-50 glass-nav transition-all duration-300 shadow-sm top-0 left-0">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center">
            <Image
              src="/back.png"
              alt="SSGI Logo"
              width={160}
              height={52}
              className="object-contain h-[52px] w-auto"
            />
          </Link>

          {/* Center Links */}
          <div className="hidden md:flex space-x-10 text-xs font-bold tracking-[0.15em] text-brand-navy uppercase">
            <Link href="/#programs" className="hover:text-gray-500 transition-colors">Programs</Link>
            <Link href="/#about" className="hover:text-gray-500 transition-colors">Facilities</Link>
            <Link href="/#contact" className="hover:text-gray-500 transition-colors">About Us</Link>
          </div>

          {/* Back to home */}
          <Link href="/" className="border border-brand-navy text-brand-navy px-6 py-3 text-xs font-bold tracking-[0.1em] uppercase hover:bg-brand-navy hover:text-white transition-colors duration-300">
            ← Back
          </Link>
        </div>
      </nav>

      {/* ── Main Content ── */}
      <div className="min-h-screen flex pt-20">

        {/* Left Side: Full-bleed hero image with overlay text */}
        <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
          <Image
            src="https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop"
            alt="Earth from space"
            fill
            className="object-cover"
          />
          {/* Dark gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-black/70 via-black/50 to-black/70" />

          {/* Text over the image */}
          <div className="relative z-10 flex flex-col justify-between p-16 w-full">
            <div />
            <div>
              <p className="text-[11px] font-bold tracking-[4px] text-white/60 uppercase mb-6">
                Client Portal
              </p>
              <h2 className="font-serif text-5xl text-white font-semibold leading-tight mb-6">
                Your gateway to<br />world-class training.
              </h2>
              <p className="text-gray-300 font-light text-lg leading-relaxed max-w-sm">
                Sign in to browse programs, submit training requests, and track your applications.
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="w-8 h-[1px] bg-white/30" />
              <p className="text-xs text-white/40 tracking-widest uppercase">Space Science & Geospatial Institute</p>
            </div>
          </div>
        </div>

        {/* Right Side: Clean white login form */}
        <div className="w-full lg:w-1/2 flex flex-col justify-center items-center px-8 py-16 bg-[#f8f9fa]">
          <div className="w-full max-w-md">

            {/* Heading */}
            <p className="text-[11px] font-bold tracking-[4px] text-gray-400 uppercase mb-4">
              Secure Access
            </p>
            <h1 className="font-serif text-4xl text-brand-navy font-semibold leading-tight mb-3">
              Welcome back.
            </h1>
            <p className="text-gray-500 font-light mb-10">
              {nextUrl?.includes('/apply')
                ? 'Sign in to complete your training request.'
                : 'Enter your credentials to access your account.'}
            </p>

            {/* Error Message */}
            {error && (
              <div className="mb-8 border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-600 rounded">
                {error}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white border border-gray-200 text-brand-navy px-5 py-4 text-sm outline-none focus:border-brand-navy transition-colors placeholder-gray-300"
                  placeholder="you@organization.gov"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-[2px]">
                    Password
                  </label>
                  <Link href="#" className="text-[11px] text-gray-400 hover:text-brand-navy transition-colors font-semibold">
                    Forgot password?
                  </Link>
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white border border-gray-200 text-brand-navy px-5 py-4 text-sm outline-none focus:border-brand-navy transition-colors placeholder-gray-300"
                  placeholder="••••••••"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-brand-navy text-white py-4 text-xs font-bold uppercase tracking-[2px] hover:bg-[#1e293b] transition-colors duration-300 disabled:opacity-60 flex items-center justify-center"
                >
                  {loading ? (
                    <span className="flex items-center gap-3">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Signing In...
                    </span>
                  ) : (
                    'Sign In  →'
                  )}
                </button>
              </div>
            </form>

            {/* Divider */}
            <div className="mt-10 pt-8 border-t border-gray-200 text-center">
              <p className="text-sm text-gray-400 font-light">
                Don't have an account?{' '}
                <Link href="/register" className="text-brand-navy font-semibold hover:underline">
                  Contact your administrator
                </Link>
              </p>
            </div>

            {/* Browse without logging in */}
            <div className="mt-4 text-center">
              <Link href="/" className="text-xs text-gray-400 hover:text-brand-navy transition-colors tracking-widest uppercase font-semibold">
                ← Browse Programs Without Signing In
              </Link>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="fixed inset-0 flex items-center justify-center bg-[#f8f9fa]">
        <div className="w-10 h-10 border-4 border-brand-navy border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
