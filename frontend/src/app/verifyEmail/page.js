'use client';

import { useEffect, useState, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { handleFetch } from '@/lib/api';

function VerifyEmailLogic() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const verification = useRef(null);
  const [status, setStatus] = useState('verifying'); // verifying, success, error
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('No verification token provided.');
      return;
    }

    let active = true;
    if (verification.current?.token !== token) {
      verification.current = { token, promise: handleFetch('/verify-email?token=' + encodeURIComponent(token)) };
    }
    const verifyToken = async () => {
      try {
        const data = await verification.current.promise;
        if (!active) return;
        setStatus('success');
        setMessage(data.message || 'Your email has been verified successfully!');
      } catch (err) {
        if (!active) return;
        setStatus('error');
        setMessage(err.message || 'Invalid or expired verification link.');
      }
    };

    verifyToken();
    return () => { active = false; };
  }, [token]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1121] overflow-hidden font-sans">
      <div className="absolute top-[-15%] right-[-10%] w-[55%] h-[55%] rounded-full bg-gradient-to-br from-[#C9A84C]/10 to-transparent blur-[130px] pointer-events-none" />
      
      <div className="relative z-10 w-full max-w-md mx-6 rounded-[24px] p-10 overflow-hidden border border-white/10 shadow-[0_0_60px_rgba(0,0,0,0.5)]" style={{ background: 'rgba(15,23,42,0.85)', backdropFilter: 'blur(40px)' }}>
        <div className="flex justify-center mb-8">
          <Link href="/">
            <Image src="/logo-transparent.png" alt="SSGI" width={200} height={60} className="object-contain" style={{ height: '60px' }} />
          </Link>
        </div>

        <h2 className="text-[26px] font-black text-white text-center mb-6">Email Verification</h2>

        {status === 'verifying' && (
          <div className="flex flex-col items-center">
            <div className="w-10 h-10 border-[3px] border-[#C9A84C]/20 border-t-[#C9A84C] rounded-full animate-spin mb-4" />
            <p className="text-[14px] text-white/50">Verifying your email address...</p>
          </div>
        )}

        {status === 'success' && (
          <div className="text-center">
            <div className="mb-6 rounded-xl border border-green-500/25 bg-green-500/10 px-4 py-6 text-[14px] font-medium text-green-400">
              {message}
            </div>
            <Link href="/login" className="inline-block px-8 py-3 rounded-xl font-extrabold text-[13px] uppercase tracking-[2px] text-black transition-all" style={{ background: 'linear-gradient(135deg, #C9A84C, #f0d080)' }}>
              Sign In Now
            </Link>
          </div>
        )}

        {status === 'error' && (
          <div className="text-center">
            <div className="mb-6 rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-6 text-[14px] font-medium text-red-400">
              {message}
            </div>
            <Link href="/login" className="inline-block text-[13px] text-white/50 hover:text-white underline">
              Return to Login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <div className="fixed inset-0 flex items-center justify-center bg-[#0B1121]">
        <div className="w-10 h-10 border-[3px] border-[#C9A84C]/20 border-t-[#C9A84C] rounded-full animate-spin" />
      </div>
    }>
      <VerifyEmailLogic />
    </Suspense>
  );
}
