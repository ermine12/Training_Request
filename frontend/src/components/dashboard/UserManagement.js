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

export default function UserManagement({ setActiveNav, availableRoles }) {
  const [adminForm, setAdminForm] = useState({ first_name: '', last_name: '', phone_number: '', email: '', role: '' });
  const [sendWelcomeEmail, setSendWelcomeEmail] = useState(true);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [adminSuccess, setAdminSuccess] = useState('');

  const validateForm = () => {
    if (!nameRegex.test(adminForm.first_name)) return "First name must only contain letters and spaces.";
    if (!nameRegex.test(adminForm.last_name)) return "Last name must only contain letters and spaces.";
    if (!ethiopianPhoneRegex.test(adminForm.phone_number)) return "Must be a valid Ethiopian phone number (e.g. 09... or +251...).";
    return null;
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault(); 
    setAdminError(''); 
    setAdminSuccess(''); 

    const validationError = validateForm();
    if (validationError) {
      setAdminError(validationError);
      return;
    }

    setAdminLoading(true);
    try {
      const data = await handleFetch('/admin/users', { method: 'POST', body: JSON.stringify(adminForm) });
      let msg = data.message || `✓ Created: ${data.user.email} (${data.user.role}).`;
      if (data.generated_password) msg += `  Temp Password: ${data.generated_password}`;
      setAdminSuccess(msg);
      setAdminForm({ ...adminForm, first_name: '', last_name: '', phone_number: '', email: '' });
    } catch (err) { 
      setAdminError(err.message); 
    } finally { 
      setAdminLoading(false); 
    }
  };

  return (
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
  );
}
