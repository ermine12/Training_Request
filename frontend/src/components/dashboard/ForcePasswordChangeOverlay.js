import React, { useState } from 'react';
import { handleFetch } from '@/lib/api';
import SSGILogo from '@/components/SSGILogo';

export default function ForcePasswordChangeOverlay({ user, onComplete }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword !== confirmPassword) {
      return setError('New passwords do not match.');
    }

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#._-])[A-Za-z\d@$!%*?&#._-]+$/;
    if (!passwordRegex.test(newPassword)) {
      return setError('Password must contain at least 1 uppercase, 1 lowercase, 1 number, and 1 special character.');
    }
    if (newPassword.length < 8) {
      return setError('Password must be at least 8 characters long.');
    }

    setLoading(true);

    try {
      await handleFetch('/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword
        })
      });
      onComplete(); // Triggers re-fetch of user profile to clear the lockout
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0A0A0C]/90 backdrop-blur-xl font-sans text-white">
      {/* Ambient glowing effect for high security vibe */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-red-500/5 rounded-full blur-[150px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-md bg-[#141417] border border-red-500/20 rounded-[32px] p-10 shadow-[0_0_50px_rgba(255,0,0,0.1)]">
        
        <div className="flex justify-center mb-8 opacity-80 scale-75">
          <SSGILogo />
        </div>

        <div className="text-center mb-8">
          <div className="inline-block bg-red-500/10 text-red-400 border border-red-500/30 px-3 py-1 rounded text-[10px] font-extrabold uppercase tracking-[2px] mb-4">
            Security Lockout
          </div>
          <h2 className="text-[28px] font-black tracking-[-0.5px] text-white leading-tight">Update Required</h2>
          <p className="text-[13px] text-[#8E8E93] mt-2">
            For security purposes, you must change the auto-generated password before accessing your workspace.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-[13px] font-semibold text-red-400 text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Temporary Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full bg-[#1A1A1D] border border-white/10 text-white px-5 py-3.5 rounded-xl text-[14px] outline-none focus:border-red-400 transition-colors"
              placeholder="Enter the password you were given"
            />
          </div>

          <div>
            <label className="block text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">New Secure Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full bg-[#1A1A1D] border border-white/10 text-white px-5 py-3.5 rounded-xl text-[14px] outline-none focus:border-red-400 transition-colors"
              placeholder="••••••••"
            />
          </div>

          <div>
            <label className="block text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Confirm New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full bg-[#1A1A1D] border border-white/10 text-white px-5 py-3.5 rounded-xl text-[14px] outline-none focus:border-red-400 transition-colors"
              placeholder="••••••••"
            />
          </div>

          <div className="pt-4">
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-red-500 py-4 text-[13px] font-extrabold uppercase tracking-[1.5px] text-white hover:bg-red-600 hover:shadow-[0_0_20px_rgba(255,0,0,0.3)] transition-all disabled:opacity-50"
            >
              {loading ? 'Securing Profile...' : 'Secure Profile & Continue'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
