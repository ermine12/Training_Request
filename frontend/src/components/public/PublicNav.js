'use client';

import Image from 'next/image';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { handleFetch } from '@/lib/api';

export default function PublicNav() {
  const router = useRouter();
  const pathname = usePathname();
  // On inner pages (not the landing page), render the white pill nav inline
  const isInnerPage = pathname !== '/' && !pathname.startsWith('/#');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [userRole, setUserRole] = useState('client');
  const notifRef = useRef(null);
  const profileRef = useRef(null);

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

  const handleNotifClick = async (notif) => {
    if (!notif.is_read) {
      try {
        await handleFetch(`/notifications/${notif.notif_id}/read`, { method: 'PUT' });
        setNotifications(prev => prev.map(n => n.notif_id === notif.notif_id ? { ...n, is_read: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));
      } catch (e) {}
    }
    if (notif.request_id) {
      setShowNotifications(false);
      router.push(`/my-requests/${notif.request_id}`);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      setIsLoggedIn(true);
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        setUserRole(payload.role || 'client');
      } catch (e) {}

      handleFetch('/me')
        .then(data => { 
          if (data?.first_name) {
            setUser(data); 
            setUserRole(data.role || 'client');
          }
        })
        .catch(() => {});
      // Only fetch notifications if logged in
      fetchNotifications();
      const interval = setInterval(() => {
        if (document.visibilityState === 'visible') {
          fetchNotifications();
        }
      }, 15000);
      return () => clearInterval(interval);
    }
  }, []);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfile(false);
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
    <nav className="nav-luxury" style={isInnerPage ? {
      position: 'relative',
      top: 'auto',
      left: 'auto',
      right: 'auto',
      background: '#ffffff',
      backgroundColor: '#ffffff',
      borderRadius: '0',
      padding: '16px 40px',
      boxShadow: 'none',
      width: '100%',
      maxWidth: '100%',
      margin: '0',
      border: 'none',
      backdropFilter: 'none',
      color: '#1A1A1A',
    } : {}}>
      {/* Logo */}
      <Link href="/" className="flex items-center gap-2">
        <Image width={501} height={498} sizes="100px" src="/logo-transparent.png" alt="ClientReady Logo" style={{ height: '100px', width: 'auto', objectFit: 'contain', margin: '-12px 0' }} />
      </Link>

      {/* Center Links */}
      <div className="nav-links hidden md:flex">
        <Link href="/#home" style={isInnerPage ? {color:'#555', fontWeight:700} : {}}>HOME</Link>
        <Link href="/#programs" style={isInnerPage ? {color:'#555', fontWeight:700} : {}}>PROGRAMS</Link>
        <Link href="/#about" style={isInnerPage ? {color:'#555', fontWeight:700} : {}}>ABOUT US</Link>
      </div>

      {/* Right Actions */}
      <div className="nav-right hidden md:flex items-center gap-4">
        {/* Removed Dark Theme Toggle per user request */}

        {isLoggedIn ? (
          <>
            {/* Notification Bell — client-facing */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => { setShowNotifications(v => !v); }}
                className="relative p-2 transition-colors"
                style={isInnerPage ? {color:'#555'} : {color: 'var(--nav-text)'}}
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
                <div className="absolute right-0 top-full mt-2 w-[340px] bg-white border border-gray-100 shadow-xl z-[999] rounded-lg overflow-hidden">
                  <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50/50">
                    <div className="flex items-center gap-2">
                      <span className="text-[12px] font-bold uppercase tracking-[1px] text-gray-900">Notifications</span>
                      {unreadCount > 0 && <span className="px-1.5 py-0.5 rounded-full bg-red-100 text-red-600 text-[9px] font-bold">{unreadCount} new</span>}
                    </div>
                    {unreadCount > 0 && (
                      <button onClick={markAllRead} className="text-[10px] text-[#C9822B] hover:text-[#A86A20] font-bold uppercase tracking-wider transition-colors">
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-[360px] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="py-12 flex flex-col items-center justify-center text-center">
                        <svg className="w-10 h-10 text-gray-200 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                        </svg>
                        <p className="text-[13px] font-medium text-gray-900">You&apos;re all caught up</p>
                        <p className="text-[11px] text-gray-500 mt-1">No new notifications right now.</p>
                      </div>
                    ) : (
                      notifications.map(n => (
                        <div
                          key={n.notif_id}
                          onClick={() => handleNotifClick(n)}
                          className={`relative px-5 py-4 border-b border-gray-50 cursor-pointer hover:bg-gray-50 transition-colors ${!n.is_read ? 'bg-orange-50/30' : ''}`}
                        >
                          {!n.is_read && <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#C9822B]" />}
                          <div className="flex items-start gap-3">
                            <div className="flex-1 min-w-0">
                              <p className={`text-[13px] mb-1 truncate ${!n.is_read ? 'font-bold text-gray-900' : 'font-medium text-gray-700'}`}>
                                {n.title}
                              </p>
                              <p className="text-[12px] text-gray-600 leading-relaxed line-clamp-2">{n.message}</p>
                              <p className="text-[10px] text-gray-400 mt-2 font-medium">
                                {new Date(n.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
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

            {userRole !== 'client' ? (
              <Link href="/dashboard" className="nav-btn hidden md:inline-block" style={isInnerPage ? {color:'#C9822B', borderColor:'#C9822B'} : {}}>
                Dashboard
              </Link>
            ) : (
              <Link href="/my-requests" className="nav-btn hidden md:inline-block" style={isInnerPage ? {color:'#C9822B', borderColor:'#C9822B'} : {}}>
                My Requests
              </Link>
            )}

            {isLoggedIn && (
              <div className="relative" ref={profileRef}>
                <button 
                  onClick={() => setShowProfile(!showProfile)}
                  className="hidden md:flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 border border-gray-200 text-[#C9822B] text-xs font-bold hover:border-[#C9822B] transition-colors overflow-hidden"
                >
                  {user?.profile_picture ? (
                    <Image unoptimized width={96} height={96} src={user.profile_picture} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <>{user?.first_name ? user.first_name.charAt(0).toUpperCase() : 'U'}</>
                  )}
                </button>

                {showProfile && (
                  <div className="absolute right-0 top-full mt-2 w-[240px] bg-white border border-gray-100 shadow-xl z-[999] rounded-lg overflow-hidden py-2">
                    <div className="px-4 py-3 border-b border-gray-50">
                      <p className="text-sm font-bold text-gray-900 truncate">{user?.first_name || 'User'} {user?.last_name || ''}</p>
                      <p className="text-xs text-gray-500 truncate mt-0.5">{user?.email || 'Loading...'}</p>
                    </div>
                    
                    <div className="py-1">
                      <Link 
                        href="/profile" 
                        className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
                        onClick={() => setShowProfile(false)}
                      >
                        <svg className="w-4 h-4 mr-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        View Profile
                      </Link>
                    </div>

                    <div className="border-t border-gray-50 py-1">
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <svg className="w-4 h-4 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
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
