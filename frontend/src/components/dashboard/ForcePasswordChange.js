'use client';

import { useState } from 'react';
import { handleFetch } from '@/lib/api';

const GLASS = {
  background: 'rgba(60, 40, 120, 0.42)',
  backdropFilter: 'blur(30px)',
  WebkitBackdropFilter: 'blur(30px)',
  border: '1px solid rgba(255,255,255,0.2)',
  boxShadow: '0 20px 60px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.25)',
};

const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#._-])[A-Za-z\d@$!%*?&#._-]+$/;

export default function ForcePasswordChange({ user, setUser }) {
  const [passwordForm, setPasswordForm] = useState({ current_password: '', new_password: '', confirm_new_password: '' });
  const [status, setStatus] = useState({ loading: false, error: '', success: '' });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const validatePassword = () => {
    if (passwordForm.new_password !== passwordForm.confirm_new_password) {
      return "New passwords do not match.";
    }
    if (passwordForm.new_password.length < 8) {
      return "Password must be at least 8 characters long.";
    }
    if (!passwordRegex.test(passwordForm.new_password)) {
      return "Password must contain at least 1 uppercase, 1 lowercase, 1 number, and 1 special character.";
    }
    return null;
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault(); 
    setStatus({ loading: false, error: '', success: '' });

    const validationError = validatePassword();
    if (validationError) {
      setStatus({ loading: false, error: validationError, success: '' });
      return;
    }

    setStatus({ loading: true, error: '', success: '' });
    try {
      await handleFetch('/password', { method: 'PUT', body: JSON.stringify({ current_password: passwordForm.current_password, new_password: passwordForm.new_password }) });
      setStatus({ loading: false, error: '', success: 'Password updated successfully! Redirecting...' });
      
      // Update the user object to remove the flag and let them into the dashboard
      setTimeout(() => {
        setUser({ ...user, requires_password_change: false });
      }, 1500);

    } catch (err) { 
      setStatus({ loading: false, error: err.message, success: '' }); 
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl" style={GLASS}>
        <div className="p-8">
          <div className="mb-8 text-center">
            <div className="w-14 h-14 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-500/30">
              <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" className="text-red-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m0 0v2m0-2h2m-2 0H10m2-11a3 3 0 100 6 3 3 0 000-6zm-7 9a7 7 0 1114 0H5z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Security Required</h2>
            <p className="text-sm text-white/60">
              You are using an auto-generated temporary password. You must change it before continuing to your dashboard.
            </p>
          </div>

          {status.error && (
            <div className="mb-6 rounded-xl px-4 py-3 text-[13px] text-red-300 bg-red-500/10 border border-red-500/20">
              {status.error}
            </div>
          )}
          {status.success && (
            <div className="mb-6 rounded-xl px-4 py-3 text-[13px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/20">
              {status.success}
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="space-y-5">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.15em] mb-2 text-white/40">Current Temp Password</label>
              <div className="relative">
                <input type={showCurrent ? "text" : "password"} required value={passwordForm.current_password}
                  onChange={e => setPasswordForm({...passwordForm, current_password: e.target.value})} className="glass-input pr-10" />
                <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/80">
                  <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                </button>
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.15em] mb-2 text-white/40">New Secure Password</label>
              <div className="relative">
                <input type={showNew ? "text" : "password"} required value={passwordForm.new_password}
                  onChange={e => setPasswordForm({...passwordForm, new_password: e.target.value})} className="glass-input pr-10" />
                <button type="button" onClick={() => setShowNew(!showNew)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/80">
                  <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                </button>
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.15em] mb-2 text-white/40">Confirm New Password</label>
              <input type={showNew ? "text" : "password"} required value={passwordForm.confirm_new_password}
                onChange={e => setPasswordForm({...passwordForm, confirm_new_password: e.target.value})} className="glass-input" />
            </div>
            <div className="pt-4">
              <button type="submit" disabled={status.loading || status.success}
                className="w-full py-3.5 rounded-xl text-white font-bold text-[14px] transition-all hover:opacity-90 flex items-center justify-center gap-2"
                style={{ background: 'linear-gradient(135deg, #e8724a 0%, #9b3a1f 100%)', boxShadow: '0 4px 24px rgba(232,114,74,0.35)' }}>
                {status.loading ? <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : 'Set Secure Password'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
