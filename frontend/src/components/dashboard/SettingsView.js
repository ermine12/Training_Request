'use client';

import { useState } from 'react';
import { handleFetch } from '@/lib/api';

const GLASS = {
  background: 'rgba(60, 40, 120, 0.22)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: '1px solid rgba(255,255,255,0.13)',
  boxShadow: '0 20px 60px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.15)',
};

const nameRegex = /^[A-Za-z\s]+$/;
const ethiopianPhoneRegex = /^(\+251|0)[97]\d{8}$/;
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#._-])[A-Za-z\d@$!%*?&#._-]+$/;

export default function SettingsView({ setActiveNav, user, setUser }) {
  const [profileForm, setProfileForm] = useState({ first_name: user?.first_name || '', last_name: user?.last_name || '', phone_number: user?.phone_number || '' });
  const [profileStatus, setProfileStatus] = useState({ loading: false, error: '', success: '' });
  const [passwordForm, setPasswordForm] = useState({ current_password: '', new_password: '', confirm_new_password: '' });
  const [passwordStatus, setPasswordStatus] = useState({ loading: false, error: '', success: '' });
  
  // Toggle for password visibility
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const validateProfile = () => {
    if (!nameRegex.test(profileForm.first_name)) return "First name must only contain letters and spaces.";
    if (!nameRegex.test(profileForm.last_name)) return "Last name must only contain letters and spaces.";
    if (!ethiopianPhoneRegex.test(profileForm.phone_number)) return "Must be a valid Ethiopian phone number (e.g. 09... or +251...).";
    return null;
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault(); 
    setProfileStatus({ loading: false, error: '', success: '' });

    const validationError = validateProfile();
    if (validationError) {
      setProfileStatus({ loading: false, error: validationError, success: '' });
      return;
    }

    setProfileStatus({ loading: true, error: '', success: '' });
    try {
      const data = await handleFetch('/profile', { method: 'PUT', body: JSON.stringify(profileForm) });
      setUser(data.user);
      setProfileStatus({ loading: false, error: '', success: data.message });
      setTimeout(() => setProfileStatus(s => ({ ...s, success: '' })), 3000);
    } catch (err) { 
      setProfileStatus({ loading: false, error: err.message, success: '' }); 
    }
  };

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
    setPasswordStatus({ loading: false, error: '', success: '' });

    const validationError = validatePassword();
    if (validationError) {
      setPasswordStatus({ loading: false, error: validationError, success: '' });
      return;
    }

    setPasswordStatus({ loading: true, error: '', success: '' });
    try {
      const data = await handleFetch('/password', { method: 'PUT', body: JSON.stringify({ current_password: passwordForm.current_password, new_password: passwordForm.new_password }) });
      setPasswordStatus({ loading: false, error: '', success: data.message });
      setPasswordForm({ current_password: '', new_password: '', confirm_new_password: '' });
      setTimeout(() => setPasswordStatus(s => ({ ...s, success: '' })), 3000);
    } catch (err) { 
      setPasswordStatus({ loading: false, error: err.message, success: '' }); 
    }
  };

  return (
    <div className="p-8 pb-12">
      <div className="max-w-[700px] mx-auto space-y-8">
        
        {/* Page header */}
        <div className="flex items-center gap-4 mb-7">
          <button onClick={() => setActiveNav('dashboard')}
            className="w-9 h-9 rounded-xl flex items-center justify-center transition-all flex-shrink-0"
            style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.6)' }}>
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
          </button>
          <div>
            <h1 className="text-[22px] font-bold leading-tight" style={{ background: 'linear-gradient(90deg, #e8724a, #d9933b)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Account Settings
            </h1>
            <p className="text-[13px] mt-0.5" style={{ color: 'rgba(255,255,255,0.38)' }}>Manage your personal information and security</p>
          </div>
        </div>

        {/* Edit Profile Card */}
        <div className="rounded-2xl" style={GLASS}>
          <div className="px-8 py-6 border-b" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
            <h2 className="text-[15px] font-bold text-white">Profile Information</h2>
            <p className="text-[12px] mt-1" style={{ color: 'rgba(255,255,255,0.35)' }}>Update your name and phone number.</p>
          </div>
          <div className="p-8">
            {profileStatus.error && (
              <div className="mb-6 rounded-xl px-5 py-3.5 text-[13px] text-red-300"
                style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)' }}>
                {profileStatus.error}
              </div>
            )}
            {profileStatus.success && (
              <div className="mb-6 rounded-xl px-5 py-3.5 text-[13px] text-emerald-300"
                style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.25)' }}>
                {profileStatus.success}
              </div>
            )}

            <form onSubmit={handleProfileSubmit} className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.15em] mb-2" style={{ color: 'rgba(255,255,255,0.45)' }}>First Name</label>
                  <input type="text" required value={profileForm.first_name}
                    onChange={e => setProfileForm({...profileForm, first_name: e.target.value})} className="glass-input" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.15em] mb-2" style={{ color: 'rgba(255,255,255,0.45)' }}>Last Name</label>
                  <input type="text" required value={profileForm.last_name}
                    onChange={e => setProfileForm({...profileForm, last_name: e.target.value})} className="glass-input" />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-[0.15em] mb-2" style={{ color: 'rgba(255,255,255,0.45)' }}>Phone Number</label>
                <input type="tel" required value={profileForm.phone_number}
                  onChange={e => setProfileForm({...profileForm, phone_number: e.target.value})} className="glass-input" />
              </div>
              <div className="pt-2 text-right">
                <button type="submit" disabled={profileStatus.loading}
                  className="px-8 py-3 rounded-xl text-white font-bold text-[13px] transition-opacity hover:opacity-90 min-w-[140px]"
                  style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)' }}>
                  {profileStatus.loading ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Change Password Card */}
        <div className="rounded-2xl" style={GLASS}>
          <div className="px-8 py-6 border-b" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
            <h2 className="text-[15px] font-bold text-white">Change Password</h2>
            <p className="text-[12px] mt-1" style={{ color: 'rgba(255,255,255,0.35)' }}>Ensure your account is using a long, secure password.</p>
          </div>
          <div className="p-8">
            {passwordStatus.error && (
              <div className="mb-6 rounded-xl px-5 py-3.5 text-[13px] text-red-300"
                style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)' }}>
                {passwordStatus.error}
              </div>
            )}
            {passwordStatus.success && (
              <div className="mb-6 rounded-xl px-5 py-3.5 text-[13px] text-emerald-300"
                style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.25)' }}>
                {passwordStatus.success}
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="space-y-5">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-[0.15em] mb-2" style={{ color: 'rgba(255,255,255,0.45)' }}>Current Password</label>
                <div className="relative">
                  <input type={showCurrentPassword ? "text" : "password"} required value={passwordForm.current_password}
                    onChange={e => setPasswordForm({...passwordForm, current_password: e.target.value})} className="glass-input pr-10" />
                  <button type="button" onClick={() => setShowCurrentPassword(!showCurrentPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/80">
                    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.15em] mb-2" style={{ color: 'rgba(255,255,255,0.45)' }}>New Password</label>
                  <div className="relative">
                    <input type={showNewPassword ? "text" : "password"} required value={passwordForm.new_password}
                      onChange={e => setPasswordForm({...passwordForm, new_password: e.target.value})} className="glass-input pr-10" />
                    <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/80">
                      <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.15em] mb-2" style={{ color: 'rgba(255,255,255,0.45)' }}>Confirm New Password</label>
                  <input type={showNewPassword ? "text" : "password"} required value={passwordForm.confirm_new_password}
                    onChange={e => setPasswordForm({...passwordForm, confirm_new_password: e.target.value})} className="glass-input" />
                </div>
              </div>
              <div className="pt-2 text-right">
                <button type="submit" disabled={passwordStatus.loading}
                  className="px-8 py-3 rounded-xl text-white font-bold text-[13px] transition-opacity hover:opacity-90 min-w-[160px]"
                  style={{ background: 'linear-gradient(135deg, #e8724a 0%, #9b3a1f 100%)', boxShadow: '0 4px 24px rgba(232,114,74,0.35)' }}>
                  {passwordStatus.loading ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>

      </div>
    </div>
  );
}
