'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { handleFetch } from '@/lib/api';

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    first_name: '', last_name: '', phone_number: '', email: '', password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const nameRegex = /^[A-Za-z\s]+$/;
    const ethiopianPhoneRegex = /^(\+251|0)[97]\d{8}$/;
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#._-])[A-Za-z\d@$!%*?&#._-]+$/;

    if (!nameRegex.test(formData.first_name)) return setError('First name must only contain letters and spaces.');
    if (!nameRegex.test(formData.last_name)) return setError('Last name must only contain letters and spaces.');
    if (!ethiopianPhoneRegex.test(formData.phone_number)) return setError('Must be a valid Ethiopian phone number (e.g. 09... or +251...).');
    if (!passwordRegex.test(formData.password)) return setError('Password must contain at least 1 uppercase, 1 lowercase, 1 number, and 1 special character.');
    if (formData.password.length < 8) return setError('Password must be at least 8 characters long.');

    setLoading(true);
    try {
      const data = await handleFetch('/register', {
        method: 'POST',
        body: JSON.stringify(formData),
      });
      // Backend now sends a verification email instead of a token
      setSuccessMsg(data.message || 'Account created! Please check your email to verify your account.');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full text-white text-[14px] px-5 py-4 rounded-xl outline-none transition-all placeholder:text-white/18";
  const inputStyle = { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)' };
  const onFocus = e => e.target.style.borderColor = '#C9A84C';
  const onBlur  = e => e.target.style.borderColor = 'rgba(255,255,255,0.09)';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0D] overflow-x-hidden overflow-y-auto font-sans py-8">

      {/* Animated background orbs */}
      <div className="absolute top-[-15%] right-[-10%] w-[55%] h-[55%] rounded-full bg-gradient-to-br from-[#C9A84C]/10 to-transparent blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-gradient-to-tr from-blue-900/12 to-transparent blur-[120px] pointer-events-none" />
      <div className="absolute top-[30%] left-[25%] w-[35%] h-[35%] rounded-full bg-[#C9A84C]/4 blur-[100px] pointer-events-none" />

      {/* Subtle grid */}
      <div className="absolute inset-0 opacity-[0.03]" style={{
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
        backgroundSize: '60px 60px'
      }} />

      {/* Main card */}
      <div className="relative z-10 flex w-full max-w-5xl mx-6 rounded-[28px] overflow-hidden border border-white/8 shadow-[0_0_80px_rgba(0,0,0,0.9)] my-auto" style={{ background: 'rgba(14,14,18,0.85)', backdropFilter: 'blur(40px)' }}>

        {/* ── LEFT PANEL ── */}
        <div className="hidden lg:flex flex-col justify-between w-[42%] p-14 relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #0D0D10 0%, #111116 100%)', borderRight: '1px solid rgba(255,255,255,0.06)' }}>
          {/* Gold top accent */}
          <div className="absolute top-0 left-0 w-full h-[2px]" style={{ background: 'linear-gradient(90deg, transparent, #C9A84C, transparent)' }} />

          <div>
            <Link href="/">
              <Image src="/logo-transparent.png" alt="SSGI" width={180} height={56} className="object-contain w-auto mb-12" style={{ height: '56px' }} />
            </Link>
            <div className="inline-block bg-[#C9A84C]/10 border border-[#C9A84C]/20 text-[#C9A84C] text-[10px] font-extrabold uppercase tracking-[3px] px-3 py-1.5 rounded-full mb-8">
              New Client
            </div>
            <h1 className="text-[38px] font-black leading-[1.1] tracking-[-1px] text-white mb-5">
              Begin your<br />
              <span className="text-white/30">journey</span><br />
              <span style={{ background: 'linear-gradient(90deg, #C9A84C, #f0d080)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                with SSGI.
              </span>
            </h1>
            <p className="text-[14px] text-white/40 leading-relaxed max-w-[85%]">
              Create a secure profile to submit training requests, track progress, and work directly with our expert team.
            </p>
          </div>

          {/* Feature list */}
          <div className="space-y-3">
            <div className="h-[1px] bg-white/8 w-full mb-4" />
            {[
              'Submit & track training requests',
              'Negotiate terms with our team',
              'Access world-class programs',
            ].map((item) => (
              <div key={item} className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(201,168,76,0.15)', border: '1px solid rgba(201,168,76,0.3)' }}>
                  <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                    <path d="M2 6l3 3 5-5" stroke="#C9A84C" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <span className="text-[13px] text-white/40">{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── RIGHT PANEL ── */}
        <div className="flex flex-col justify-center w-full lg:w-[58%] p-10 lg:p-14 overflow-y-auto">

          {/* Mobile logo */}
          <div className="lg:hidden mb-8 flex justify-center">
            <Link href="/">
              <Image src="/logo-transparent.png" alt="SSGI" width={140} height={44} className="object-contain" style={{ height: '44px' }} />
            </Link>
          </div>

          <div className="max-w-[420px] w-full mx-auto">
            <p className="text-[10px] font-extrabold tracking-[4px] uppercase mb-3" style={{ color: '#C9A84C' }}>Create Account</p>
            <h2 className="text-[28px] font-black text-white tracking-[-0.5px] mb-2">Register as a Client</h2>
            <p className="text-[13px] text-white/35 mb-8">Fill in your details to open a secure channel with SSGI.</p>

            {error && (
              <div className="mb-6 rounded-2xl border border-red-500/25 bg-red-500/8 px-5 py-4 text-[13px] font-semibold text-red-400">
                {error}
              </div>
            )}

            {successMsg ? (
              <div className="text-center py-8">
                <div className="mb-6 w-16 h-16 rounded-full bg-green-500/10 border border-green-500/25 flex items-center justify-center mx-auto">
                  <svg width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="#4ade80" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <h3 className="text-[18px] font-bold text-white mb-2">Check Your Email!</h3>
                <p className="text-[13px] text-white/50 mb-6 leading-relaxed">{successMsg}</p>
                <Link href="/login" className="inline-block px-8 py-3 rounded-xl font-extrabold text-[13px] uppercase tracking-[2px] text-black" style={{ background: 'linear-gradient(135deg, #C9A84C, #f0d080)' }}>
                  Go to Login
                </Link>
              </div>
            ) : (
              {/* Name row */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-extrabold text-white/35 uppercase tracking-[2px] mb-2">First Name</label>
                  <input type="text" required placeholder="Abebe" value={formData.first_name}
                    onChange={e => setFormData({ ...formData, first_name: e.target.value })}
                    className={inputClass} style={inputStyle} onFocus={onFocus} onBlur={onBlur} />
                </div>
                <div>
                  <label className="block text-[10px] font-extrabold text-white/35 uppercase tracking-[2px] mb-2">Last Name</label>
                  <input type="text" required placeholder="Kebede" value={formData.last_name}
                    onChange={e => setFormData({ ...formData, last_name: e.target.value })}
                    className={inputClass} style={inputStyle} onFocus={onFocus} onBlur={onBlur} />
                </div>
              </div>

              {/* Phone */}
              <div>
                <label className="block text-[10px] font-extrabold text-white/35 uppercase tracking-[2px] mb-2">Phone Number</label>
                <input type="tel" required placeholder="+251 9... or 09..." value={formData.phone_number}
                  onChange={e => setFormData({ ...formData, phone_number: e.target.value })}
                  className={inputClass} style={inputStyle} onFocus={onFocus} onBlur={onBlur} />
              </div>

              {/* Email */}
              <div>
                <label className="block text-[10px] font-extrabold text-white/35 uppercase tracking-[2px] mb-2">Email Address</label>
                <input type="email" required placeholder="name@company.com" value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  className={inputClass} style={inputStyle} onFocus={onFocus} onBlur={onBlur} />
              </div>

              {/* Password */}
              <div>
                <label className="block text-[10px] font-extrabold text-white/35 uppercase tracking-[2px] mb-2">Password</label>
                <div className="relative">
                  <input type={showPassword ? 'text' : 'password'} required minLength={8}
                    placeholder="Min 8 chars, upper, lower, number, symbol"
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                    className={inputClass + ' pr-12'} style={inputStyle} onFocus={onFocus} onBlur={onBlur} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors">
                    {showPassword
                      ? <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" /></svg>
                      : <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    }
                  </button>
                </div>
              </div>

              {/* Submit */}
              <div className="pt-2">
                <button type="submit" disabled={loading}
                  className="w-full py-4 rounded-xl font-extrabold text-[13px] uppercase tracking-[2px] text-black transition-all disabled:opacity-50 flex items-center justify-center gap-3"
                  style={{ background: loading ? 'rgba(201,168,76,0.6)' : 'linear-gradient(135deg, #C9A84C, #f0d080)', boxShadow: '0 4px 24px rgba(201,168,76,0.25)' }}>
                  {loading
                    ? <><span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />Creating Account...</>
                    : 'Create Account →'
                  }
                </button>
              </div>
            </form>
            )}

            {/* Footer */}
            <div className="mt-8 pt-6 text-center" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
              <p className="text-[13px] text-white/30">
                Already have an account?{' '}
                <Link href="/login" className="font-bold transition-colors hover:opacity-80" style={{ color: '#C9A84C' }}>
                  Sign In
                </Link>
              </p>
              <Link href="/" className="inline-block mt-3 text-[11px] text-white/20 hover:text-white/40 transition-colors uppercase tracking-widest font-semibold">
                ← Back to Home
              </Link>
            </div>
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .placeholder\\:text-white\\/18::placeholder { color: rgba(255,255,255,0.18); }
        input::placeholder { color: rgba(255,255,255,0.18); }
        input:-webkit-autofill { -webkit-box-shadow: 0 0 0 100px #18181c inset !important; -webkit-text-fill-color: white !important; }
      `}} />
    </div>
  );
}
