'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { handleFetch } from '@/lib/api';

export default function PublicNav() {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      setIsLoggedIn(true);
      // Fetch full user details since JWT doesn't contain first_name/last_name
      handleFetch('/me')
        .then(data => {
          if (data && data.first_name) {
            setUser(data);
          }
        })
        .catch(() => {
          // Silent catch - if token is invalid, they'll be logged out eventually
        });
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    router.push('/');
  };

  return (
    <nav className="fixed w-full z-50 glass-nav transition-all duration-300 shadow-sm top-0 left-0 bg-white/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-6 h-28 flex items-center justify-between">
        
        {/* Logo */}
        <Link href="/" className="flex items-center shrink-0">
          <img
            src="/back.png"
            alt="SSGI Logo"
            className="h-[100px] w-auto object-contain"
          />
        </Link>

        {/* Center Links */}
        <div className="hidden md:flex space-x-10 text-xs font-bold tracking-[0.15em] text-[#0f172a] uppercase">
          <Link href="/" className="hover:text-gray-400 transition-colors">Programs</Link>
          <Link href="/" className="hover:text-gray-400 transition-colors">Facilities</Link>
          <Link href="/" className="hover:text-gray-400 transition-colors">About Us</Link>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-6">
          {isLoggedIn ? (
            <>
              {user && (
                <div className="hidden md:flex items-center gap-3">
                  <div className="text-right">
                    <strong className="block text-sm text-[#0f172a] font-semibold">{user.first_name} {user.last_name}</strong>
                  </div>
                  <div className="flex items-center justify-center w-10 h-10 rounded-full bg-[#f8f9fa] border border-gray-200 text-[#0f172a] font-bold text-sm">
                    {user.first_name ? user.first_name.charAt(0).toUpperCase() : 'U'}
                    {user.last_name ? user.last_name.charAt(0).toUpperCase() : ''}
                  </div>
                </div>
              )}
              <Link
                href="/my-requests"
                className="hidden md:inline-flex border border-[#0f172a] text-[#0f172a] px-5 py-2 text-xs font-bold tracking-[0.1em] uppercase hover:bg-[#0f172a] hover:text-white transition-colors duration-300"
              >
                My Requests
              </Link>
              <button
                onClick={handleLogout}
                className="text-xs font-bold tracking-[0.1em] uppercase text-gray-400 hover:text-[#0f172a] transition-colors flex items-center gap-1"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span className="hidden md:inline">Sign Out</span>
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="border border-[#0f172a] text-[#0f172a] px-6 py-3 text-xs font-bold tracking-[0.1em] uppercase hover:bg-[#0f172a] hover:text-white transition-colors duration-300"
            >
              Login
            </Link>
          )}
        </div>

      </div>
    </nav>
  );
}
