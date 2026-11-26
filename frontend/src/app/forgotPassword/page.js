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
    <div className="login-page-wrapper">
      <div className="bg-split" />

      <div className="login-card">
        <div className="left-panel">
          <div className="lp-content">
            <div className="lp-top">
              <span className="lp-title">Training Portal</span>
            </div>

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

        <div className="right-wrapper">
          <div className="right-bg" />
          <div className="right-slant" /> 
          
          <div className="right-content">
            <div className="form-container">
              <h1 className="greeting" style={{ fontSize: '32px', marginBottom: '8px' }}>Reset Password</h1>
              <p className="greeting-sub">Enter your email address and we&apos;ll send you a link to reset your password.</p>

              {error && (
                <div className="mb-4 rounded-xl border border-red-500/20 bg-red-50 px-4 py-3 text-[13px] font-semibold text-red-600">
                  {error}
                </div>
              )}

              {message ? (
                <div className="text-center py-8">
                  <div className="mb-6 w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto">
                    <svg width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="#16a34a" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <h3 className="text-[18px] font-bold text-gray-900 mb-2">Check Your Email!</h3>
                  <p className="text-[13px] text-gray-500 mb-6 leading-relaxed">{message}</p>
                  <Link href="/login" className="btn-submit" style={{ display: 'inline-block', textAlign: 'center', textDecoration: 'none' }}>
                    Return to Login
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="w-full">
                  <div className="input-group">
                    <input type="email" placeholder="Email address" required value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                  
                  <button type="submit" disabled={loading} className="btn-submit" style={{ marginTop: '12px' }}>
                    {loading ? 'Sending Link...' : 'Send Reset Link'}
                  </button>
                </form>
              )}

              <div className="signup-text" style={{ marginTop: '24px' }}>
                Remembered your password? <Link href="/login">Sign In</Link>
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

        .lp-bottom { display: flex; align-items: center; justify-content: space-between; }
        .profile { display: flex; align-items: center; gap: 12px; }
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

        .form-container { width: 100%; max-width: 320px; margin: 0 auto; display: flex; flex-direction: column; justify-content: center; margin-bottom: auto; margin-top: auto; }
        .greeting { font-size: 40px; font-weight: 900; color: #0f172a; margin-bottom: 4px; letter-spacing: -1px; line-height: 1.1; }
        .greeting-sub { font-size: 14px; color: #64748b; margin-bottom: 24px; }

        .input-group { width: 100%; margin-bottom: 14px; }
        .input-group input { width: 100%; padding: 13px 16px; border: 1.5px solid #e2e8f0; border-radius: 12px; font-size: 14px; font-family: 'Inter', sans-serif; outline: none; background: #f8fafc; color: #0f172a; transition: all 0.2s; }
        .input-group input::placeholder { color: #94a3b8; font-weight: 500; }
        .input-group input:focus { border-color: #C9A84C; background: #fff; box-shadow: 0 0 0 3px rgba(201,168,76,0.1); }

        .btn-submit { width: 100%; padding: 15px; background: #e53e3e; border: none; border-radius: 12px; color: #fff; font-size: 14px; font-weight: 700; cursor: pointer; margin-bottom: 20px; box-shadow: 0 4px 14px rgba(229,62,62,0.3); transition: all 0.2s; }
        .btn-submit:hover { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(229,62,62,0.4); }
        .btn-submit:disabled { opacity: 0.7; cursor: not-allowed; }

        .signup-text { font-size: 12.5px; color: #64748b; margin-bottom: 0px; text-align: center; }
        .signup-text a { color: #e53e3e; text-decoration: none; font-weight: 700; }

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
