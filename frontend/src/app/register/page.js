'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { handleFetch } from '@/lib/api';
import StarryBackground from '@/components/StarryBackground';
import SSGILogo from '@/components/SSGILogo';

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
    <>
      <StarryBackground />
      <div className="absolute inset-0 z-50 flex h-screen w-screen items-center justify-center overflow-x-hidden overflow-y-auto text-white font-sans pointer-events-none py-10">
        
        <div className="relative z-10 flex w-full max-w-4xl overflow-hidden rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.5)] flex-col md:flex-row border border-white/10 pointer-events-auto mx-4 md:mx-0 my-auto">
          
          {/* Left Side: Logo Panel */}
          <div className="relative flex w-full md:w-5/12 overflow-hidden items-center justify-center min-h-[300px] md:min-h-[540px] bg-[#1d1836]">
            {/* Subtle inner stars */}
            <div className="absolute top-8 left-12 h-1 w-1 rounded-full bg-white opacity-80" />
            <div className="absolute top-32 right-10 h-1.5 w-1.5 rounded-full bg-blue-200 opacity-90 shadow-[0_0_8px_2px_rgba(255,255,255,0.6)]" />
            <div className="absolute bottom-20 left-8 h-2 w-2 rounded-full bg-white opacity-50 blur-[1px]" />
            <div className="absolute top-1/2 left-1/3 h-1 w-1 rounded-full bg-white opacity-40" />
            <SSGILogo />
          </div>

          {/* Right Side: Form */}
          <div className="flex w-full flex-col justify-center bg-gradient-to-br from-[#d36450] via-[#944141] to-[#361e31] p-10 md:w-7/12">
            
            {error && (
              <div className="mb-6 rounded border border-red-300/50 bg-red-500/20 p-3 text-sm text-red-100 shadow-md">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={formData.first_name}
                    onChange={(e) => setFormData({...formData, first_name: e.target.value})}
                    placeholder="First Name"
                    className="w-full bg-transparent border-0 border-b-2 border-white/40 py-2 text-white placeholder:text-white/70 focus:border-white focus:outline-none focus:ring-0 transition-colors"
                  />
                </div>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={formData.last_name}
                    onChange={(e) => setFormData({...formData, last_name: e.target.value})}
                    placeholder="Last Name"
                    className="w-full bg-transparent border-0 border-b-2 border-white/40 py-2 text-white placeholder:text-white/70 focus:border-white focus:outline-none focus:ring-0 transition-colors"
                  />
                </div>
              </div>

              <div className="relative">
                <input
                  type="tel"
                  required
                  value={formData.phone_number}
                  onChange={(e) => setFormData({...formData, phone_number: e.target.value})}
                  placeholder="Phone Number"
                  className="w-full bg-transparent border-0 border-b-2 border-white/40 py-2 text-white placeholder:text-white/70 focus:border-white focus:outline-none focus:ring-0 transition-colors"
                />
              </div>

              <div className="relative">
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  placeholder="Email"
                  className="w-full bg-transparent border-0 border-b-2 border-white/40 py-2 text-white placeholder:text-white/70 focus:border-white focus:outline-none focus:ring-0 transition-colors"
                />
              </div>

              <div className="relative">
                <input
                  type="password"
                  required
                  minLength={6}
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  placeholder="Password"
                  className="w-full bg-transparent border-0 border-b-2 border-white/40 py-2 text-white placeholder:text-white/70 focus:border-white focus:outline-none focus:ring-0 transition-colors"
                />
              </div>

              <div className="pt-8">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 rounded bg-white/10 border border-white/40 py-3 text-lg font-medium tracking-wide text-white hover:bg-white/20 transition-colors shadow-[0_4px_14px_0_rgba(0,0,0,0.1)]"
                >
                  {loading ? <div className="w-5 h-5 border-2 border-white/50 border-t-white rounded-full animate-spin"></div> : 'Sign Up'}
                </button>
              </div>
            </form>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-between text-sm">
              <Link href="#" className="text-white/80 hover:text-white hover:underline transition-colors mb-4 sm:mb-0">
                Need Help?
              </Link>
              <div className="text-white/80">
                Already have an account?{' '}
                <Link href="/login" className="text-white font-semibold hover:underline transition-colors">
                  Sign In
                </Link>
              </div>
            </div>
          </div>

        </div>
      </div>
    </>
  );
}
