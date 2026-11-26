'use client';
import Image from 'next/image';
import { useState, useEffect, useRef } from 'react';
import { handleFetch } from '@/lib/api';

export default function DashboardProfile({ user, onProfileUpdated }) {
  const [passwordData, setPasswordData] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [passwordStatus, setPasswordStatus] = useState({ loading: false, error: null, success: false });
  const [uploadingPic, setUploadingPic] = useState(false);
  const [localUser, setLocalUser] = useState(user);
  const fileInputRef = useRef(null);

  // Sync local user whenever parent re-fetches (e.g. after photo upload or tab switch)
  useEffect(() => {
    setLocalUser(user);
  }, [user]);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwordData.new_password !== passwordData.confirm_password) {
      setPasswordStatus({ loading: false, error: "New passwords don't match.", success: false });
      return;
    }
    setPasswordStatus({ loading: true, error: null, success: false });
    try {
      await handleFetch('/password', {
        method: 'PUT',
        body: JSON.stringify({
          current_password: passwordData.current_password,
          new_password: passwordData.new_password
        })
      });
      setPasswordStatus({ loading: false, error: null, success: true });
      setPasswordData({ current_password: '', new_password: '', confirm_password: '' });
      setTimeout(() => setPasswordStatus(p => ({ ...p, success: false })), 3000);
    } catch (err) {
      setPasswordStatus({ loading: false, error: err.message || 'Failed to change password.', success: false });
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingPic(true);
    const formData = new FormData();
    formData.append('profile_picture', file);
    try {
      const res = await handleFetch('/profile/picture', { method: 'POST', body: formData });
      if (res.profile_picture) {
        setLocalUser(prev => ({ ...prev, profile_picture: res.profile_picture }));
        if (onProfileUpdated) onProfileUpdated();
      }
    } catch (err) {
      alert('Failed to upload picture. ' + (err.message || ''));
    } finally {
      setUploadingPic(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const FIELD = {
    label: { fontSize: '10px', fontWeight: 700, color: 'var(--dash-ink3)', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '6px', display: 'block' },
    value: { background: 'rgba(255,255,255,0.04)', border: '1px solid var(--dash-border)', borderRadius: '8px', padding: '12px 16px', fontSize: '14px', color: 'var(--dash-ink)', fontWeight: 500 },
    input: { width: '100%', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--dash-border)', borderRadius: '8px', padding: '12px 16px', fontSize: '14px', color: 'var(--dash-ink)', outline: 'none', fontFamily: 'inherit', transition: 'border-color 0.2s' }
  };

  const initials = `${localUser?.first_name?.charAt(0) || 'U'}${localUser?.last_name?.charAt(0) || ''}`.toUpperCase();

  return (
    <div className="dash-main px-10 py-6" style={{ overflowY: 'auto' }}>
      <div style={{ maxWidth: '820px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: '28px' }}>
          <p style={{ fontSize: '11px', fontWeight: 700, color: 'var(--dash-gold)', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '6px' }}>Settings</p>
          <h1 style={{ fontSize: '26px', fontWeight: 900, color: 'var(--dash-ink)', letterSpacing: '-0.5px' }}>My Profile</h1>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: '24px', alignItems: 'start' }}>

          {/* LEFT: Avatar card */}
          <div style={{ background: 'var(--dash-surface)', border: '1px solid var(--dash-border)', borderRadius: '16px', padding: '28px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />

            <div
              onClick={() => fileInputRef.current?.click()}
              style={{ position: 'relative', width: '96px', height: '96px', borderRadius: '50%', marginBottom: '16px', cursor: 'pointer' }}
              title="Click to change photo"
            >
              {localUser?.profile_picture ? (
                <Image unoptimized width={96} height={96} src={localUser.profile_picture} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
              ) : (
                <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: 'linear-gradient(135deg, var(--dash-gold), #a87820)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', fontWeight: 900, color: '#000' }}>
                  {initials}
                </div>
              )}
              {/* Hover overlay */}
              <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'rgba(0,0,0,0.55)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: uploadingPic ? 1 : 0, transition: 'opacity 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.opacity = '1'}
                onMouseLeave={e => !uploadingPic && (e.currentTarget.style.opacity = '0')}
              >
                {uploadingPic ? (
                  <div style={{ width: '24px', height: '24px', border: '3px solid rgba(255,255,255,0.3)', borderTop: '3px solid white', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                ) : (
                  <>
                    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                    <span style={{ color: 'white', fontSize: '9px', fontWeight: 700, marginTop: '4px', textTransform: 'uppercase', letterSpacing: '1px' }}>Change</span>
                  </>
                )}
              </div>
            </div>

            <div style={{ fontWeight: 800, fontSize: '15px', color: 'var(--dash-ink)', marginBottom: '4px' }}>{localUser?.first_name} {localUser?.last_name}</div>
            <div style={{ fontSize: '11px', color: 'var(--dash-ink3)', textTransform: 'capitalize', marginBottom: '16px' }}>{localUser?.role?.replace(/_/g, ' ')}</div>

            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingPic}
              style={{ width: '100%', padding: '9px', background: 'transparent', border: '1px solid var(--dash-border)', borderRadius: '8px', color: 'var(--dash-ink3)', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', cursor: 'pointer', transition: 'all 0.2s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--dash-gold)'; e.currentTarget.style.color = 'var(--dash-gold)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--dash-border)'; e.currentTarget.style.color = 'var(--dash-ink3)'; }}
            >
              {uploadingPic ? 'Uploading...' : 'Change Photo'}
            </button>
          </div>

          {/* RIGHT: Info + Password */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

            {/* Personal Info card */}
            <div style={{ background: 'var(--dash-surface)', border: '1px solid var(--dash-border)', borderRadius: '16px', padding: '28px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 800, color: 'var(--dash-ink)', marginBottom: '20px', paddingBottom: '14px', borderBottom: '1px solid var(--dash-border)' }}>Personal Information</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                {[
                  { label: 'First Name', value: localUser?.first_name, locked: false },
                  { label: 'Last Name', value: localUser?.last_name, locked: false },
                  { label: 'Phone Number', value: localUser?.phone_number, locked: false },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <label style={FIELD.label}>{label}</label>
                    <div style={FIELD.value}>{value || '—'}</div>
                  </div>
                ))}
                {/* Email — locked, cannot be changed */}
                <div>
                  <label style={FIELD.label}>
                    Email Address
                    <span style={{ marginLeft: '6px', color: 'var(--dash-ink3)', fontSize: '9px', letterSpacing: '1px' }}>· CANNOT BE CHANGED</span>
                  </label>
                  <div style={{ ...FIELD.value, display: 'flex', alignItems: 'center', gap: '8px', opacity: 0.6, cursor: 'not-allowed' }}>
                    <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0, color: 'var(--dash-ink3)' }}>
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                      <path d="M7 11V7a5 5 0 0110 0v4"/>
                    </svg>
                    {localUser?.email || '—'}
                  </div>
                </div>
              </div>
            </div>

            {/* Change Password card */}
            <div style={{ background: 'var(--dash-surface)', border: '1px solid var(--dash-border)', borderRadius: '16px', padding: '28px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 800, color: 'var(--dash-ink)', marginBottom: '20px', paddingBottom: '14px', borderBottom: '1px solid var(--dash-border)' }}>Change Password</h3>

              {passwordStatus.error && (
                <div style={{ marginBottom: '16px', padding: '12px 16px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: '8px', fontSize: '13px', color: '#f87171' }}>
                  {passwordStatus.error}
                </div>
              )}
              {passwordStatus.success && (
                <div style={{ marginBottom: '16px', padding: '12px 16px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: '8px', fontSize: '13px', color: '#34d399' }}>
                  ✓ Password updated successfully!
                </div>
              )}

              <form onSubmit={handlePasswordChange} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {[
                  { key: 'current_password', label: 'Current Password' },
                  { key: 'new_password', label: 'New Password' },
                  { key: 'confirm_password', label: 'Confirm New Password' },
                ].map(({ key, label }) => (
                  <div key={key}>
                    <label style={FIELD.label}>{label}</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={passwordData[key]}
                      onChange={e => setPasswordData({ ...passwordData, [key]: e.target.value })}
                      style={FIELD.input}
                      onFocus={e => e.target.style.borderColor = 'var(--dash-gold)'}
                      onBlur={e => e.target.style.borderColor = 'var(--dash-border)'}
                    />
                  </div>
                ))}

                <div style={{ paddingTop: '6px' }}>
                  <button
                    type="submit"
                    disabled={passwordStatus.loading}
                    style={{ padding: '12px 28px', background: 'var(--dash-gold)', border: 'none', borderRadius: '8px', color: '#000', fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px', cursor: 'pointer', opacity: passwordStatus.loading ? 0.6 : 1, transition: 'opacity 0.2s' }}
                  >
                    {passwordStatus.loading ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            </div>

          </div>
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
