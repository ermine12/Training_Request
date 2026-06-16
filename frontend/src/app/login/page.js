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
    <div className="login-page-wrapper">
      
      {/* Diagonal background split */}
      <div className="bg-split" />

      {/* Main floating card */}
      <div className="login-card">

        {/* LEFT: Image panel */}
        <div className="left-panel">
          <div className="lp-content">
            {/* Top nav */}
            <div className="lp-top">
              <span className="lp-title">Training Portal</span>

            </div>

            {/* Bottom profile */}
            <div className="lp-bottom">
              <div className="profile">
                <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center p-1 border-2 border-white/30 overflow-hidden">
                  <Image src="/logo-transparent.png" alt="SSGI Logo" width={40} height={40} className="object-contain" />
                </div>
                <div className="profile-info">
                  <span className="profile-name">SSGI Institute</span>
                  <span className="profile-role">Addis Ababa, Ethiopia</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Form panel with unbalanced cutout slant */}
        <div className="right-wrapper">
          <div className="right-bg" />
          <div className="right-slant" /> 
          
          <div className="right-content">
            <div className="rp-header">
              <Image src="/logo-transparent.png" alt="SSGI Logo" width={120} height={40} className="logo-img" />

            </div>

            <div className="form-container">
              <h1 className="greeting">Hi there</h1>
              <p className="greeting-sub">Welcome to SSGI Training Portal</p>

              {deactivated && (
                <div className="mb-4 rounded-xl border border-orange-500/20 bg-orange-50 px-4 py-3">
                  <p className="text-[13px] font-bold text-orange-600 mb-1">⚠ Account Deactivated</p>
                  <p className="text-[12px] text-orange-600/80">Your account has been deactivated. Please contact your administrator.</p>
                </div>
              )}

              {error && (
                <div className="mb-4 rounded-xl border border-red-500/20 bg-red-50 px-4 py-3 text-[13px] font-semibold text-red-600">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="w-full">
                <div className="input-group">
                  <input type="email" placeholder="Email address" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                
                <div className="input-group" style={{ position: 'relative' }}>
                  <input type={showPassword ? "text" : "password"} placeholder="Password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', background: 'none', border: 'none', cursor: 'pointer' }}>
                    {showPassword
                      ? <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" /></svg>
                      : <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    }
                  </button>
                </div>

                <Link href="/forgot-password" className="forgot-link">Forgot password?</Link>


                <button type="submit" disabled={loading} className="btn-submit">
                  {loading ? 'Signing In...' : 'Sign In'}
                </button>
              </form>

              <div className="signup-text">
                Don't have an account? <Link href="/register">Sign up</Link>
              </div>

              <div className="social-icons">
                <div className="social-icon"><svg fill="currentColor" viewBox="0 0 24 24"><path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z"/></svg></div>
                <div className="social-icon"><svg fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg></div>
                <div className="social-icon"><svg fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg></div>
                <div className="social-icon"><svg fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .login-page-wrapper {
          position: fixed; inset: 0;
          background-color: #f3f4f6;
          display: flex; align-items: center; justify-content: center;
          font-family: 'Inter', sans-serif; overflow: hidden;
        }
        
        .bg-split {
          position: absolute; top: 0; left: 0; bottom: 0; right: 0;
          background-image: url('/love.jpg'); background-size: cover; background-position: center;
          clip-path: polygon(0 0, 58% 0, 42% 100%, 0 100%); z-index: 0;
        }
        .bg-split::after {
          content: ''; position: absolute; inset: 0; background: rgba(0, 0, 0, 0.45);
        }

        .login-card {
          position: relative; z-index: 1;
          width: 980px; height: 580px; max-height: 85vh;
          background: #ffffff; border-radius: 36px; padding: 12px;
          box-shadow: 0 30px 60px rgba(0,0,0,0.15); display: flex; overflow: hidden;
        }

        .left-panel {
          position: absolute; top: 12px; left: 12px; bottom: 12px; width: 58%;
          background-image: url('/love.jpg'); background-size: cover; background-position: center;
          border-radius: 28px; overflow: hidden;
        }
        .left-panel::before {
          content: ''; position: absolute; inset: 0;
          background: linear-gradient(180deg, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.0) 40%, rgba(0,0,0,0.7) 100%);
        }
        .lp-content {
          position: relative; z-index: 2; display: flex; flex-direction: column;
          justify-content: space-between; height: 100%; padding: 32px 36px; padding-right: 15%;
        }
        .lp-top { display: flex; align-items: center; justify-content: space-between; }
        .lp-title { color: #fff; font-size: 13.5px; font-weight: 700; letter-spacing: 0.5px; }
        .lp-actions { display: flex; align-items: center; gap: 12px; }
        .btn-text { color: rgba(255,255,255,0.8); font-size: 12.5px; font-weight: 600; text-decoration: none; transition: color 0.2s; }
        .btn-text:hover { color: #fff; }
        .btn-pill { color: #fff; border: 1.5px solid rgba(255,255,255,0.6); border-radius: 100px; padding: 6px 16px; font-size: 12px; font-weight: 700; text-decoration: none; transition: all 0.2s; }
        .btn-pill:hover { background: rgba(255,255,255,0.15); border-color: #fff; }

        .lp-bottom { display: flex; align-items: center; justify-content: space-between; }
        .profile { display: flex; align-items: center; gap: 12px; }
        .profile-img { width: 42px; height: 42px; border-radius: 50%; background: linear-gradient(135deg, #C9A84C, #f0d080); display: flex; align-items: center; justify-content: center; color: #111; font-weight: 900; font-size: 16px; border: 2px solid rgba(255,255,255,0.3); }
        .profile-info { display: flex; flex-direction: column; }
        .profile-name { color: #fff; font-size: 13.5px; font-weight: 700; }
        .profile-role { color: rgba(255,255,255,0.6); font-size: 11px; margin-top: 2px; }

        .right-wrapper {
          position: absolute; top: 12px; right: 12px; bottom: 12px; width: 50%;
          pointer-events: none; z-index: 5;
        }
        .right-slant {
          position: absolute; top: -50px; bottom: -50px; left: -20px; width: 150px;
          background: #ffffff; transform: rotate(9.5deg); border-radius: 40px;
          box-shadow: -15px 0 30px rgba(0,0,0,0.06);
        }
        .right-bg {
          position: absolute; top: 0; right: 0; bottom: 0; left: 50px;
          background: #ffffff; border-radius: 0 28px 28px 0;
        }

        .right-content {
          position: absolute; inset: 0; pointer-events: auto; display: flex;
          flex-direction: column; padding: 24px 44px;
        }
        .rp-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: auto; }
        .logo-img { height: 40px; width: auto; object-fit: contain; }
        .lang-pill { border: 1.5px solid #eaeaea; border-radius: 100px; padding: 6px 12px; font-size: 11.5px; font-weight: 700; color: #64748b; display: flex; align-items: center; gap: 4px; cursor: pointer; transition: all 0.2s; }
        .lang-pill:hover { border-color: #cbd5e1; color: #334155; }

        .form-container { width: 100%; max-width: 320px; margin: 0 auto; display: flex; flex-direction: column; justify-content: center; margin-bottom: auto; }
        .greeting { font-size: 40px; font-weight: 900; color: #0f172a; margin-bottom: 4px; letter-spacing: -1px; line-height: 1.1; }
        .greeting-sub { font-size: 14px; color: #64748b; margin-bottom: 28px; }

        .input-group { width: 100%; margin-bottom: 14px; }
        .input-group input { width: 100%; padding: 13px 16px; border: 1.5px solid #e2e8f0; border-radius: 12px; font-size: 14px; font-family: 'Inter', sans-serif; outline: none; background: #f8fafc; color: #0f172a; transition: all 0.2s; }
        .input-group input::placeholder { color: #94a3b8; font-weight: 500; }
        .input-group input:focus { border-color: #C9A84C; background: #fff; box-shadow: 0 0 0 3px rgba(201,168,76,0.1); }

        .forgot-link { display: block; width: 100%; text-align: right; font-size: 12px; color: #e53e3e; text-decoration: none; font-weight: 600; margin-top: -6px; margin-bottom: 20px; transition: opacity 0.2s; }
        .forgot-link:hover { opacity: 0.7; }

        .or-divider { display: flex; align-items: center; width: 100%; gap: 12px; margin-bottom: 16px; }
        .or-line { flex: 1; height: 1px; background: #e2e8f0; }
        .or-text { font-size: 12px; color: #94a3b8; font-weight: 500; }

        .btn-google { width: 100%; padding: 13px; background: #fff; border: 1.5px solid #e2e8f0; border-radius: 12px; display: flex; align-items: center; justify-content: center; gap: 10px; font-size: 13px; font-weight: 600; color: #334155; cursor: pointer; margin-bottom: 14px; transition: all 0.2s; }
        .btn-google:hover { border-color: #C9A84C; background: #fffcf5; }
        .btn-google svg { width: 18px; height: 18px; }

        .btn-submit { width: 100%; padding: 15px; background: #e53e3e; border: none; border-radius: 12px; color: #fff; font-size: 14px; font-weight: 700; cursor: pointer; margin-bottom: 20px; box-shadow: 0 4px 14px rgba(229,62,62,0.3); transition: all 0.2s; }
        .btn-submit:hover { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(229,62,62,0.4); }
        .btn-submit:disabled { opacity: 0.7; cursor: not-allowed; }

        .signup-text { font-size: 12.5px; color: #64748b; margin-bottom: 24px; text-align: center; }
        .signup-text a { color: #e53e3e; text-decoration: none; font-weight: 700; }

        .social-icons { display: flex; gap: 14px; justify-content: center; }
        .social-icon { width: 36px; height: 36px; border-radius: 10px; background: #fff; border: 1.5px solid #e2e8f0; display: flex; align-items: center; justify-content: center; color: #64748b; cursor: pointer; transition: all 0.2s; }
        .social-icon:hover { border-color: #C9A84C; color: #C9822B; background: #fffcf5; }

        @media (max-width: 800px) {
          .login-page-wrapper { position: static; min-height: 100vh; padding: 24px; display: flex; align-items: center; }
          .login-card { height: auto; max-height: none; flex-direction: column; overflow: visible; padding: 0; width: 100%; }
          .left-panel { position: relative; width: 100%; height: 260px; top: 0; left: 0; border-radius: 36px 36px 0 0; }
          .right-wrapper { position: relative; width: 100%; height: auto; top: 0; left: 0; right: 0; padding: 32px 20px; }
          .right-slant, .right-bg { display: none; }
          .right-content { position: relative; padding: 0; }
          .bg-split { clip-path: none; }
        }
      `}} />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="fixed inset-0 flex items-center justify-center bg-[#f3f4f6]">
        <div className="w-10 h-10 border-[3px] border-[#e53e3e]/20 border-t-[#e53e3e] rounded-full animate-spin" />
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
