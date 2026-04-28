'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { handleFetch } from '@/lib/api';
import StarryBackground from '@/components/StarryBackground';

const NAV_ITEMS = [
  { label: 'Dashboard', id: 'dashboard', icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg> },
  { label: 'Requests',  id: 'requests',  icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg> },
  { label: 'Users',     id: 'users',     icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg> },
  { label: 'Reports',   id: 'reports',   icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M18 20V10M12 20V4M6 20v-6"/></svg> },
  { label: 'Settings',  id: 'settings',  icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg> },
];

// ── Design tokens ──────────────────────────────────────────────────────────
const GLASS = {
  background: 'rgba(60, 40, 120, 0.22)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: '1px solid rgba(255,255,255,0.13)',
  boxShadow: '0 20px 60px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.15)',
};
const INPUT_BG = 'rgba(0, 0, 0, 0.28)';

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeNav, setActiveNav] = useState('users');
  const [adminForm, setAdminForm] = useState({ first_name: '', last_name: '', phone_number: '', email: '', role: '' });
  const [sendWelcomeEmail, setSendWelcomeEmail] = useState(true);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [adminSuccess, setAdminSuccess] = useState('');

  const [profileForm, setProfileForm] = useState({ first_name: '', last_name: '', phone_number: '' });
  const [profileStatus, setProfileStatus] = useState({ loading: false, error: '', success: '' });
  const [passwordForm, setPasswordForm] = useState({ current_password: '', new_password: '', confirm_new_password: '' });
  const [passwordStatus, setPasswordStatus] = useState({ loading: false, error: '', success: '' });

  useEffect(() => {
    (async () => {
      try {
        const data = await handleFetch('/me');
        setUser(data);
        setProfileForm({ first_name: data.first_name, last_name: data.last_name, phone_number: data.phone_number });
        if (data.role === 'admin') setAdminForm(f => ({...f, role: 'director'}));
        if (data.role === 'director') setAdminForm(f => ({...f, role: 'program_manager'}));
        if (data.role === 'program_manager') setAdminForm(f => ({...f, role: 'staff'}));
      } catch { localStorage.removeItem('token'); router.push('/login'); }
      finally { setLoading(false); }
    })();
  }, [router]);

  const handleLogout = () => { localStorage.removeItem('token'); router.push('/login'); };

  const handleAdminSubmit = async (e) => {
    e.preventDefault(); setAdminError(''); setAdminSuccess(''); setAdminLoading(true);
    try {
      const data = await handleFetch('/admin/users', { method: 'POST', body: JSON.stringify(adminForm) });
      let msg = data.message || `✓ Created: ${data.user.email} (${data.user.role}).`;
      if (data.generated_password) msg += `  Temp Password: ${data.generated_password}`;
      setAdminSuccess(msg);
      setAdminForm({ ...adminForm, first_name: '', last_name: '', phone_number: '', email: '' });
    } catch (err) { setAdminError(err.message); }
    finally { setAdminLoading(false); }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault(); setProfileStatus({ loading: true, error: '', success: '' });
    try {
      const data = await handleFetch('/profile', { method: 'PUT', body: JSON.stringify(profileForm) });
      setUser(data.user);
      setProfileStatus({ loading: false, error: '', success: data.message });
      setTimeout(() => setProfileStatus(s => ({ ...s, success: '' })), 3000);
    } catch (err) { setProfileStatus({ loading: false, error: err.message, success: '' }); }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault(); setPasswordStatus({ loading: true, error: '', success: '' });
    if (passwordForm.new_password !== passwordForm.confirm_new_password) {
      return setPasswordStatus({ loading: false, error: 'New passwords do not match', success: '' });
    }
    try {
      const data = await handleFetch('/password', { method: 'PUT', body: JSON.stringify({ current_password: passwordForm.current_password, new_password: passwordForm.new_password }) });
      setPasswordStatus({ loading: false, error: '', success: data.message });
      setPasswordForm({ current_password: '', new_password: '', confirm_new_password: '' });
      setTimeout(() => setPasswordStatus(s => ({ ...s, success: '' })), 3000);
    } catch (err) { setPasswordStatus({ loading: false, error: err.message, success: '' }); }
  };

  const getAvailableRoles = () => {
    if (!user) return [];
    if (user.role === 'admin') return ['director', 'program_manager', 'staff'];
    if (user.role === 'director') return ['program_manager', 'staff'];
    if (user.role === 'program_manager') return ['staff'];
    return [];
  };

  if (loading || !user) return (
    <><StarryBackground />
      <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(8,4,24,0.9)' }}>
        <div className="w-11 h-11 border-[3px] border-white/10 border-t-[#e8724a] rounded-full animate-spin" />
      </div>
    </>
  );

  const availableRoles = getAvailableRoles();
  const canCreateUsers = availableRoles.length > 0;

  return (
    <>
      <StarryBackground />

      <style>{`
        * { scrollbar-width: thin; scrollbar-color: rgba(232,114,74,0.4) transparent; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(232,114,74,0.4); border-radius: 99px; }
        .glass-input {
          width: 100%; padding: 11px 16px; border-radius: 10px;
          background: rgba(0,0,0,0.28); border: 1px solid rgba(255,255,255,0.12);
          color: white; font-size: 14px; outline: none; transition: border-color 0.2s;
        }
        .glass-input::placeholder { color: rgba(255,255,255,0.3); }
        .glass-input:focus { border-color: rgba(232,114,74,0.7); }
        .glass-input option { background: #1a1040; color: white; }
      `}</style>

      {/* ── Full-screen app shell ── */}
      <div className="fixed inset-0 z-10 flex flex-col font-sans">

        {/* ══ NAVBAR ══ */}
        <header className="flex-shrink-0 h-[70px] flex items-center justify-between px-8"
          style={{ background: 'rgba(8,4,24,0.92)', borderBottom: '1px solid rgba(255,255,255,0.07)', backdropFilter: 'blur(12px)' }}>
          <img src="/back.png" alt="SSGI" className="h-[52px] w-auto object-contain" />
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-[15px] font-semibold text-white leading-tight">{user?.first_name} {user?.last_name}</p>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] mt-0.5" style={{ color: '#e8724a' }}>
                {user?.role?.replace('_', ' ')}
              </p>
            </div>
            <button onClick={handleLogout}
              className="px-5 py-2.5 rounded-xl text-white text-[13px] font-semibold transition-all duration-200"
              style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)' }}
              onMouseEnter={e => e.currentTarget.style.background='rgba(232,114,74,0.18)'}
              onMouseLeave={e => e.currentTarget.style.background='rgba(255,255,255,0.07)'}>
              Logout
            </button>
          </div>
        </header>

        {/* ══ BODY ══ */}
        <div className="flex flex-1 min-h-0 overflow-hidden">

          {/* ── SIDEBAR ── */}
          <aside className="w-[220px] flex-shrink-0 flex flex-col py-7 px-3"
            style={{ background: 'rgba(8,4,24,0.93)', borderRight: '1px solid rgba(255,255,255,0.06)' }}>

            <nav className="flex-1 flex flex-col gap-0.5">
              {NAV_ITEMS.map(item => {
                const isActive = activeNav === item.id;
                return (
                  <button key={item.id} onClick={() => setActiveNav(item.id)}
                    className="w-full flex items-center gap-3.5 px-4 py-[11px] rounded-xl text-[13.5px] font-medium transition-all duration-150 text-left"
                    style={{
                      background: isActive ? 'rgba(232,114,74,0.15)' : 'transparent',
                      border: isActive ? '1px solid rgba(232,114,74,0.25)' : '1px solid transparent',
                      color: isActive ? 'white' : 'rgba(255,255,255,0.38)',
                    }}>
                    <span style={{ color: isActive ? '#e8724a' : 'rgba(255,255,255,0.25)' }}>{item.icon}</span>
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Bottom user profile strip */}
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }} className="pt-5 space-y-0.5">
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)' }}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-bold text-white flex-shrink-0"
                  style={{ background: 'linear-gradient(135deg, #e8724a 0%, #7a2020 100%)' }}>
                  {user?.first_name?.[0]}{user?.last_name?.[0]}
                </div>
                <div className="min-w-0">
                  <p className="text-[12.5px] font-semibold text-white truncate">{user?.first_name} {user?.last_name}</p>
                  <p className="text-[11px] truncate" style={{ color: 'rgba(255,255,255,0.3)' }}>{user?.email}</p>
                </div>
              </div>
              <button className="w-full flex items-center gap-3.5 px-4 py-[11px] rounded-xl text-[13px] font-medium transition-all duration-150 text-left"
                style={{ color: 'rgba(255,255,255,0.28)', border: '1px solid transparent' }}>
                <svg width="17" height="17" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" style={{ color: 'rgba(255,255,255,0.2)' }}>
                  <circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>
                </svg>
                Help &amp; Support
              </button>
            </div>
          </aside>

          {/* ── MAIN CONTENT — galaxy shows through here ── */}
          <main className="flex-1 overflow-y-auto">

            {/* ── Create Internal User ── */}
            {activeNav === 'users' && canCreateUsers && (
              <div className="p-8 pb-12">
                <div className="max-w-[700px] mx-auto">

                  {/* Page header */}
                  <div className="flex items-center gap-4 mb-7">
                    <button onClick={() => setActiveNav('dashboard')}
                      className="w-9 h-9 rounded-xl flex items-center justify-center transition-all flex-shrink-0"
                      style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.6)' }}>
                      <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
                    </button>
                    <div>
                      <h1 className="text-[22px] font-bold leading-tight" style={{ background: 'linear-gradient(90deg, #e8724a, #d9933b)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                        Create Internal User
                      </h1>
                      <p className="text-[13px] mt-0.5" style={{ color: 'rgba(255,255,255,0.38)' }}>Provision a new account for your organization</p>
                    </div>
                  </div>

                  {/* Glass Form Card */}
                  <div className="rounded-2xl" style={GLASS}>
                    <div className="p-8">
                      {adminError && (
                        <div className="mb-6 rounded-xl px-5 py-3.5 text-[13px] text-red-300"
                          style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)' }}>
                          {adminError}
                        </div>
                      )}
                      {adminSuccess && (
                        <div className="mb-6 rounded-xl px-5 py-3.5 text-[13px] text-emerald-300 font-mono break-words"
                          style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.25)' }}>
                          {adminSuccess}
                        </div>
                      )}

                      <form onSubmit={handleAdminSubmit} className="space-y-5">

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[11px] font-bold uppercase tracking-[0.15em] mb-2" style={{ color: 'rgba(255,255,255,0.45)' }}>First Name</label>
                            <input type="text" required placeholder="Enter first name" value={adminForm.first_name}
                              onChange={e => setAdminForm({...adminForm, first_name: e.target.value})} className="glass-input" />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold uppercase tracking-[0.15em] mb-2" style={{ color: 'rgba(255,255,255,0.45)' }}>Last Name</label>
                            <input type="text" required placeholder="Enter last name" value={adminForm.last_name}
                              onChange={e => setAdminForm({...adminForm, last_name: e.target.value})} className="glass-input" />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[11px] font-bold uppercase tracking-[0.15em] mb-2" style={{ color: 'rgba(255,255,255,0.45)' }}>Phone Number</label>
                            <input type="tel" required placeholder="Enter phone number" value={adminForm.phone_number}
                              onChange={e => setAdminForm({...adminForm, phone_number: e.target.value})} className="glass-input" />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold uppercase tracking-[0.15em] mb-2" style={{ color: 'rgba(255,255,255,0.45)' }}>Email</label>
                            <input type="email" required placeholder="Enter email address" value={adminForm.email}
                              onChange={e => setAdminForm({...adminForm, email: e.target.value})} className="glass-input" />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4">
                          <div>
                            <label className="block text-[11px] font-bold uppercase tracking-[0.15em] mb-2" style={{ color: 'rgba(255,255,255,0.45)' }}>Role</label>
                            <div className="relative">
                              <select required value={adminForm.role}
                                onChange={e => setAdminForm({...adminForm, role: e.target.value})}
                                className="glass-input appearance-none pr-10 cursor-pointer">
                                <option value="" disabled>Select role</option>
                                {availableRoles.map(r => (
                                  <option key={r} value={r}>{r.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
                                ))}
                              </select>
                              <svg className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" style={{ color: 'rgba(255,255,255,0.35)' }}><path d="M6 9l6 6 6-6"/></svg>
                            </div>
                          </div>
                        </div>

                        {/* Send Welcome Email */}
                        <div className="flex items-center justify-between rounded-xl px-5 py-4"
                          style={{ background: 'rgba(0,0,0,0.18)', border: '1px solid rgba(255,255,255,0.08)' }}>
                          <div>
                            <p className="text-[14px] font-semibold text-white">Send Welcome Email</p>
                            <p className="text-[12px] mt-0.5" style={{ color: 'rgba(255,255,255,0.32)' }}>Send credentials to the user via email</p>
                          </div>
                          <button type="button" onClick={() => setSendWelcomeEmail(!sendWelcomeEmail)}
                            className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-300 flex-shrink-0"
                            style={{ background: sendWelcomeEmail ? '#e8724a' : 'rgba(255,255,255,0.12)' }}>
                            <span className="inline-block h-4 w-4 rounded-full bg-white shadow transition-transform duration-300"
                              style={{ transform: sendWelcomeEmail ? 'translateX(24px)' : 'translateX(4px)' }} />
                          </button>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-3 pt-2">
                          <button type="button" onClick={() => setActiveNav('dashboard')}
                            className="px-8 py-3 rounded-xl text-[13px] font-semibold transition-all"
                            style={{ color: 'rgba(255,255,255,0.45)', border: '1px solid transparent' }}>
                            Cancel
                          </button>
                          <button type="submit" disabled={adminLoading}
                            className="flex-1 py-3 rounded-xl text-white font-bold text-[14px] flex items-center justify-center gap-2 transition-opacity hover:opacity-90"
                            style={{ background: 'linear-gradient(135deg, #e8724a 0%, #9b3a1f 100%)', boxShadow: '0 4px 24px rgba(232,114,74,0.35)' }}>
                            {adminLoading
                              ? <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                              : 'Create User'}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── Dashboard Home ── */}
            {activeNav === 'dashboard' && (
              <div className="p-8">
                <div className="max-w-[700px] mx-auto space-y-6">
                  {/* Welcome */}
                  <div>
                    <h1 className="text-[28px] font-bold text-white">
                      Good day, <span style={{ color: '#e8724a' }}>{user?.first_name}!</span>
                    </h1>
                    <p className="text-[13px] mt-1" style={{ color: 'rgba(255,255,255,0.35)' }}>{user?.email}</p>
                  </div>
                  {/* Stat cards */}
                  <div className="grid grid-cols-3 gap-4">
                    {[
                      { label: 'Total Requests', value: '—', color: '#e8724a' },
                      { label: 'Pending Approval', value: '—', color: '#d9933b' },
                      { label: 'Team Members', value: '—', color: '#818cf8' },
                    ].map(card => (
                      <div key={card.label} className="rounded-2xl p-6" style={GLASS}>
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] mb-3" style={{ color: 'rgba(255,255,255,0.38)' }}>{card.label}</p>
                        <p className="text-[40px] font-bold leading-none" style={{ color: card.color }}>{card.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ── Settings ── */}
            {activeNav === 'settings' && (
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
                          <input type="password" required value={passwordForm.current_password}
                            onChange={e => setPasswordForm({...passwordForm, current_password: e.target.value})} className="glass-input" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[11px] font-bold uppercase tracking-[0.15em] mb-2" style={{ color: 'rgba(255,255,255,0.45)' }}>New Password</label>
                            <input type="password" required value={passwordForm.new_password}
                              onChange={e => setPasswordForm({...passwordForm, new_password: e.target.value})} className="glass-input" />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold uppercase tracking-[0.15em] mb-2" style={{ color: 'rgba(255,255,255,0.45)' }}>Confirm New Password</label>
                            <input type="password" required value={passwordForm.confirm_new_password}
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
            )}

            {/* Placeholder pages */}
            {['requests', 'reports'].includes(activeNav) && (
              <div className="flex items-center justify-center min-h-full">
                <p className="text-[12px] font-bold uppercase tracking-[0.25em]" style={{ color: 'rgba(255,255,255,0.18)' }}>
                  {activeNav.charAt(0).toUpperCase() + activeNav.slice(1)} — Coming Soon
                </p>
              </div>
            )}

          </main>
        </div>
      </div>
    </>
  );
}
