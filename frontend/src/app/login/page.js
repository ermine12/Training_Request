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
  const deactivated = searchParams.get('reason') === 'deactivated';

  const destination = searchParams.get('next') || '';
  const nextUrl = /^\/(?:apply|profile|my-requests|myRequests)(?:\/[\da-f-]+)?(?:\?[^#]*)?$/i.test(destination) ? destination : '/my-requests';

  useEffect(() => {
    const reason = searchParams.get('reason');
    if (reason === 'deactivated') return;
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        if (!payload.exp || payload.exp * 1000 <= Date.now()) {
          localStorage.removeItem('token');
          return;
        }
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
          router.push(nextUrl);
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
            <div className="form-container">
              <h1 className="greeting" style={{ fontSize: '28px', marginBottom: '8px' }}>Welcome to SSGI Training Portal</h1>
              <p className="greeting-sub">Sign in to access your dashboard.</p>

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
                Don&apos;t have an account? <Link href="/register">Sign up</Link>
              </div>

              <div className="social-icons">
                <a href="https://web.facebook.com/esstiethiopia?_rdc=1&_rdr#" target="_blank" rel="noopener noreferrer" className="social-icon">
                  <svg fill="currentColor" viewBox="0 0 24 24"><path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z"/></svg>
                </a>
                <a href="https://x.com/ssgi2022" target="_blank" rel="noopener noreferrer" className="social-icon">
                  <svg fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                </a>
                <a href="https://www.youtube.com/channel/UCiFzlJraHEdMPH6FikAMHww" target="_blank" rel="noopener noreferrer" className="social-icon">
                  <svg fill="currentColor" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.5 12 3.5 12 3.5s-7.505 0-9.377.55a3.016 3.016 0 0 0-2.122 2.136C0 8.078 0 12 0 12s0 3.922.501 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.55 9.377.55 9.377.55s7.505 0 9.377-.55a3.016 3.016 0 0 0 2.122-2.136C24 15.922 24 12 24 12s0-3.922-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
                </a>
                <a href="https://t.me/spacegeospatial" target="_blank" rel="noopener noreferrer" className="social-icon">
                  <svg fill="currentColor" viewBox="0 0 24 24"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.836 8.358-1.996 9.394c-.152.686-.554.854-1.123.535l-3.104-2.288-1.498 1.442c-.166.166-.305.305-.625.305l.223-3.167 5.762-5.204c.25-.223-.055-.347-.388-.125L8.01 13.722 4.945 12.76c-.667-.208-.68-.667.139-.986l11.97-4.618c.556-.208 1.042.125.826 1.196z"/></svg>
                </a>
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
