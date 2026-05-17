'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { handleFetch } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
        // We will later handle the 'requires_password_change' logic here or in the dashboard
        router.push('/dashboard');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F0F11] overflow-hidden text-white font-sans selection:bg-[#E9ED2B] selection:text-black">
      
      {/* Ambient Neon Glows */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-[#E9ED2B]/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-500/5 blur-[100px] pointer-events-none" />

      {/* Main Glassmorphism Container */}
      <div className="relative z-10 flex w-full max-w-5xl rounded-[32px] overflow-hidden border border-white/10 bg-[#141417]/80 backdrop-blur-3xl shadow-[0_0_50px_rgba(0,0,0,0.8)] mx-6 h-[600px]">
        
        {/* Left Side: Cyber Stealth Branding */}
        <div className="hidden md:flex flex-col justify-between w-[45%] bg-[#0A0A0C] border-r border-white/5 p-12 relative overflow-hidden">
          {/* Subtle grid pattern overlay */}
          <div className="absolute inset-0 bg-[url('/grid.svg')] bg-center opacity-10 pointer-events-none" />
          
          <div className="relative z-10">
            <h2 className="text-[12px] font-extrabold tracking-[4px] text-[#E9ED2B] uppercase mb-4">SSGI Secure Gateway</h2>
            <h1 className="text-[42px] font-black leading-[1.1] tracking-[-1px] text-white">
              Space Science<br />
              <span className="text-white/40">&</span> Geospatial<br />
              Institute.
            </h1>
          </div>

          <div className="relative z-10">
            <div className="w-16 h-1 bg-[#E9ED2B] mb-6"></div>
            <p className="text-[14px] text-[#8E8E93] leading-relaxed max-w-[80%]">
              Authorized personnel only. Access the central command center for training requests and program management.
            </p>
          </div>
        </div>

        {/* Right Side: Form */}
        <div className="flex w-full md:w-[55%] flex-col justify-center p-12 relative">
          
          <div className="max-w-[380px] w-full mx-auto">
            <h2 className="text-[28px] font-black tracking-[-0.5px] text-white mb-2">Welcome Back</h2>
            <p className="text-[13px] text-[#8E8E93] mb-8">Enter your credentials to access the secure network.</p>

            {error && (
              <div className="mb-8 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-[13px] font-semibold text-red-400">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Username / Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#1A1A1D] border border-white/10 text-white px-5 py-4 rounded-xl text-[14px] outline-none focus:border-[#E9ED2B] transition-colors"
                  placeholder="Enter your email"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px]">Password</label>
                  <Link href="#" className="text-[11px] text-[#E9ED2B] hover:text-white transition-colors font-bold">
                    Forgot?
                  </Link>
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#1A1A1D] border border-white/10 text-white px-5 py-4 rounded-xl text-[14px] outline-none focus:border-[#E9ED2B] transition-colors"
                  placeholder="••••••••"
                />
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#E9ED2B] py-4 text-[13px] font-extrabold uppercase tracking-[1.5px] text-black hover:shadow-[0_0_20px_rgba(233,237,43,0.3)] transition-all disabled:opacity-50"
                >
                  {loading ? 'Authenticating...' : 'Sign In'}
                </button>
              </div>
            </form>

            <div className="mt-10 pt-8 border-t border-white/10 text-center">
              <p className="text-[13px] text-[#8E8E93]">
                New to the system?{' '}
                <Link href="/register" className="text-white font-bold hover:text-[#E9ED2B] transition-colors">
                  Submit a Request
                </Link>
              </p>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
