'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { handleFetch } from '@/lib/api';

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone_number: '',
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    // Frontend Validation
    const nameRegex = /^[A-Za-z\s]+$/;
    const ethiopianPhoneRegex = /^(\+251|0)[97]\d{8}$/;
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#._-])[A-Za-z\d@$!%*?&#._-]+$/;

    if (!nameRegex.test(formData.first_name)) return setError("First name must only contain letters and spaces.");
    if (!nameRegex.test(formData.last_name)) return setError("Last name must only contain letters and spaces.");
    if (!ethiopianPhoneRegex.test(formData.phone_number)) return setError("Must be a valid Ethiopian phone number (e.g. 09... or +251...).");
    if (!passwordRegex.test(formData.password)) return setError("Password must contain at least 1 uppercase, 1 lowercase, 1 number, and 1 special character.");
    if (formData.password.length < 8) return setError("Password must be at least 8 characters long.");

    setLoading(true);

    try {
      const data = await handleFetch('/register', {
        method: 'POST',
        body: JSON.stringify(formData),
      });

      if (data.token) {
        localStorage.setItem('token', data.token);
        router.push('/dashboard');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F0F11] overflow-x-hidden overflow-y-auto text-white font-sans selection:bg-[#E9ED2B] selection:text-black py-10">
      
      {/* Ambient Neon Glows */}
      <div className="absolute top-[10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-[#E9ED2B]/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-blue-500/5 blur-[100px] pointer-events-none" />

      {/* Main Glassmorphism Container */}
      <div className="relative z-10 flex w-full max-w-5xl rounded-[32px] overflow-hidden border border-white/10 bg-[#141417]/80 backdrop-blur-3xl shadow-[0_0_50px_rgba(0,0,0,0.8)] mx-6 my-auto min-h-[650px]">
        
        {/* Left Side: Cyber Stealth Branding */}
        <div className="hidden md:flex flex-col justify-between w-[45%] bg-[#0A0A0C] border-r border-white/5 p-12 relative overflow-hidden">
          {/* Subtle grid pattern overlay */}
          <div className="absolute inset-0 bg-[url('/grid.svg')] bg-center opacity-10 pointer-events-none" />
          
          <div className="relative z-10">
            <h2 className="text-[12px] font-extrabold tracking-[4px] text-[#E9ED2B] uppercase mb-4">SSGI Secure Gateway</h2>
            <h1 className="text-[42px] font-black leading-[1.1] tracking-[-1px] text-white">
              Initialize<br />
              <span className="text-white/40">Your</span> Request<br />
              Protocol.
            </h1>
          </div>

          <div className="relative z-10">
            <div className="w-16 h-1 bg-[#E9ED2B] mb-6"></div>
            <p className="text-[14px] text-[#8E8E93] leading-relaxed max-w-[80%]">
              Create a secure client profile to submit training requests, track progress, and negotiate terms directly with our experts.
            </p>
          </div>
        </div>

        {/* Right Side: Form */}
        <div className="flex w-full md:w-[55%] flex-col justify-center p-12 relative overflow-y-auto custom-scrollbar">
          
          <div className="max-w-[380px] w-full mx-auto">
            <h2 className="text-[28px] font-black tracking-[-0.5px] text-white mb-2">Create Profile</h2>
            <p className="text-[13px] text-[#8E8E93] mb-8">Fill in your details to open a secure channel.</p>

            {error && (
              <div className="mb-8 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-[13px] font-semibold text-red-400">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">First Name</label>
                  <input
                    type="text"
                    required
                    value={formData.first_name}
                    onChange={(e) => setFormData({...formData, first_name: e.target.value})}
                    className="w-full bg-[#1A1A1D] border border-white/10 text-white px-5 py-3.5 rounded-xl text-[14px] outline-none focus:border-[#E9ED2B] transition-colors"
                    placeholder="John"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Last Name</label>
                  <input
                    type="text"
                    required
                    value={formData.last_name}
                    onChange={(e) => setFormData({...formData, last_name: e.target.value})}
                    className="w-full bg-[#1A1A1D] border border-white/10 text-white px-5 py-3.5 rounded-xl text-[14px] outline-none focus:border-[#E9ED2B] transition-colors"
                    placeholder="Doe"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Phone Number</label>
                <input
                  type="tel"
                  required
                  value={formData.phone_number}
                  onChange={(e) => setFormData({...formData, phone_number: e.target.value})}
                  className="w-full bg-[#1A1A1D] border border-white/10 text-white px-5 py-3.5 rounded-xl text-[14px] outline-none focus:border-[#E9ED2B] transition-colors"
                  placeholder="+251..."
                />
              </div>

              <div>
                <label className="block text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Email Address</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className="w-full bg-[#1A1A1D] border border-white/10 text-white px-5 py-3.5 rounded-xl text-[14px] outline-none focus:border-[#E9ED2B] transition-colors"
                  placeholder="name@company.com"
                />
              </div>

              <div>
                <label className="block text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Secure Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  className="w-full bg-[#1A1A1D] border border-white/10 text-white px-5 py-3.5 rounded-xl text-[14px] outline-none focus:border-[#E9ED2B] transition-colors"
                  placeholder="••••••••"
                />
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#E9ED2B] py-4 text-[13px] font-extrabold uppercase tracking-[1.5px] text-black hover:shadow-[0_0_20px_rgba(233,237,43,0.3)] transition-all disabled:opacity-50"
                >
                  {loading ? 'Initializing...' : 'Initialize Profile'}
                </button>
              </div>
            </form>

            <div className="mt-8 pt-6 border-t border-white/10 text-center">
              <p className="text-[13px] text-[#8E8E93]">
                Already established a link?{' '}
                <Link href="/login" className="text-white font-bold hover:text-[#E9ED2B] transition-colors">
                  Sign In Here
                </Link>
              </p>
            </div>
          </div>

        </div>

      </div>

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.2); }
      `}} />
    </div>
  );
}
