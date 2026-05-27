'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { handleFetch } from '@/lib/api';

export default function PublicNav() {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('dark');
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = useRef(null);

  // Load theme from localStorage on mount
  useEffect(() => {
    const savedTheme = localStorage.getItem('app-theme');
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.setAttribute('data-theme', savedTheme);
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('app-theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
  };

  const fetchNotifications = async () => {
    try {
      const data = await handleFetch('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (e) {}
  };

  const markAllRead = async () => {
    try {
      await handleFetch('/notifications/read-all', { method: 'PUT' });
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch (e) {}
  };

  const markOneRead = async (notifId) => {
    try {
      await handleFetch(`/notifications/${notifId}/read`, { method: 'PUT' });
      setNotifications(prev => prev.map(n => n.notif_id === notifId ? { ...n, is_read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (e) {}
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      setIsLoggedIn(true);
      handleFetch('/me')
        .then(data => { if (data?.first_name) setUser(data); })
        .catch(() => {});
      // Only fetch notifications if logged in
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 15000);
      return () => clearInterval(interval);
    }
  }, []);

  // Close notification dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    router.push('/');
  };

  return (
    <nav className="nav-luxury">
      {/* Logo */}
      <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
        <img
          src={theme === 'light' ? '/logo.png' : '/ssgi-logo.png'}
          alt="SSGI Logo"
          style={{ 
            height: '44px', width: 'auto', objectFit: 'contain', 
            mixBlendMode: theme === 'light' ? 'multiply' : 'lighten' 
          }}
        />
      </Link>

      {/* Center Links */}
      <div className="nav-links hidden md:flex">
        <Link href="/#programs">Programs</Link>
        <Link href="/#facilities">Facilities</Link>
        <Link href="/#about">About Us</Link>
      </div>

      {/* Right Actions */}
      <div className="nav-right">
        {/* Theme toggle */}
        <button 
          onClick={toggleTheme}
          className="text-muted hover:text-cream transition-colors p-2"
          aria-label="Toggle Theme"
        >
          {theme === 'dark' ? (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
          )}
        </button>

        {isLoggedIn ? (
          <>
            {/* Notification Bell — client-facing */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => { setShowNotifications(v => !v); }}
                className="relative p-2 text-muted hover:text-cream transition-colors"
                aria-label="Notifications"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 top-full mt-2 w-[320px] bg-ink2 border border-border shadow-2xl z-[999] rounded-sm overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                    <span className="text-[11px] font-bold uppercase tracking-[2px] text-cream">Notifications</span>
                    {unreadCount > 0 && (
                      <button onClick={markAllRead} className="text-[10px] text-gold hover:opacity-80 font-bold uppercase tracking-wider">
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-[340px] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="py-10 text-center text-[12px] text-muted">No notifications yet.</div>
                    ) : (
                      notifications.map(n => (
                        <div
                          key={n.notif_id}
                          onClick={() => !n.is_read && markOneRead(n.notif_id)}
                          className={`px-4 py-3 border-b border-border cursor-pointer hover:bg-ink transition-colors ${!n.is_read ? 'bg-ink' : ''}`}
                        >
                          <div className="flex items-start gap-2">
                            {!n.is_read && <div className="w-1.5 h-1.5 rounded-full bg-gold mt-1.5 shrink-0" />}
                            <div className={!n.is_read ? '' : 'ml-3.5'}>
                              <p className="text-[12px] font-bold text-cream mb-0.5">{n.title}</p>
                              <p className="text-[11px] text-muted leading-relaxed">{n.message}</p>
                              <p className="text-[10px] text-muted mt-1 opacity-60">
                                {new Date(n.created_at).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {user && (
              <div className="hidden md:flex items-center gap-3">
                <span className="nav-user">{user.first_name} {user.last_name}</span>
                <div className="nav-avatar">
                  {user.first_name ? user.first_name.charAt(0).toUpperCase() : 'U'}
                  {user.last_name ? user.last_name.charAt(0).toUpperCase() : ''}
                </div>
              </div>
            )}
            <Link href="/my-requests" className="nav-btn hidden md:inline-block">
              My Requests
            </Link>
            <button
              onClick={handleLogout}
              className="text-xs font-bold tracking-widest uppercase text-dim hover:text-cream transition-colors flex items-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span className="hidden md:inline">Sign Out</span>
            </button>
          </>
        ) : (
          <Link href="/login" className="nav-btn">
            Login
          </Link>
        )}
      </div>
    </nav>
  );
}
