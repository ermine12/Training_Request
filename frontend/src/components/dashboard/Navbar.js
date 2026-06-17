'use client';

import { useState, useEffect, useRef } from 'react';
import { handleFetch } from '@/lib/api';

export default function Navbar({ user, handleLogout }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const data = await handleFetch('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Poll every 30 seconds for new notifications
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchNotifications();
      }
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const markAsRead = async (id) => {
    try {
      await handleFetch(`/notifications/${id}/read`, { method: 'PUT' });
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await handleFetch(`/notifications/read-all`, { method: 'PUT' });
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <header className="flex-shrink-0 h-[70px] flex items-center justify-between px-8 relative z-50"
      style={{ background: 'rgba(8,4,24,0.92)', borderBottom: '1px solid rgba(255,255,255,0.07)', backdropFilter: 'blur(12px)' }}>
      <img src="/logo-transparent.png" alt="SSGI" className="w-auto object-contain" style={{ height: '68px' }} />
      <div className="flex items-center gap-6">
        
        {/* Notification Bell */}
        <div className="relative" ref={dropdownRef}>
          <button onClick={() => setShowDropdown(!showDropdown)}
            className="p-2.5 rounded-xl transition-all relative"
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
            onMouseEnter={e => e.currentTarget.style.background='rgba(255,255,255,0.1)'}
            onMouseLeave={e => e.currentTarget.style.background='rgba(255,255,255,0.05)'}>
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" className="text-white/80">
              <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            {unreadCount > 0 && (
              <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center bg-[#e8724a] text-[10px] font-bold text-white shadow-[0_0_10px_rgba(232,114,74,0.6)]">
                {unreadCount > 9 ? '9+' : unreadCount}
              </div>
            )}
          </button>

          {/* Dropdown Menu */}
          {showDropdown && (
            <div className="absolute top-full right-0 mt-3 w-[360px] rounded-2xl shadow-2xl overflow-hidden animate-fade-in"
                 style={{ background: 'rgba(20,15,35,0.98)', border: '1px solid rgba(255,255,255,0.12)', backdropFilter: 'blur(20px)' }}>
              <div className="p-4 border-b border-white/10 flex justify-between items-center">
                <h4 className="text-[14px] font-bold text-white">Notifications</h4>
                {unreadCount > 0 && (
                  <button onClick={markAllAsRead} className="text-[11px] font-bold text-[#e8724a] hover:text-white transition-colors">
                    Mark all as read
                  </button>
                )}
              </div>
              <div className="max-h-[350px] overflow-y-auto" style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(232,114,74,0.4) transparent' }}>
                {notifications.length === 0 ? (
                  <div key="no-notifs" className="p-6 text-center text-[13px] text-white/40">You have no notifications.</div>
                ) : (
                  notifications.map((notif) => (
                    <div key={notif.notif_id} 
                         onClick={() => markAsRead(notif.notif_id)}
                         className={`p-4 border-b border-white/5 cursor-pointer transition-colors hover:bg-white/5 ${!notif.is_read ? 'bg-white/[0.03]' : ''}`}>
                      <div className="flex justify-between items-start mb-1">
                        <h5 className={`text-[13px] font-bold ${!notif.is_read ? 'text-[#e8724a]' : 'text-white/80'}`}>{notif.title}</h5>
                        {!notif.is_read && <div className="w-2 h-2 rounded-full bg-[#e8724a] mt-1 shadow-[0_0_6px_#e8724a]" />}
                      </div>
                      <p className="text-[12px] text-white/60 leading-relaxed">{notif.message}</p>
                      <p className="text-[10px] text-white/30 mt-2 uppercase tracking-wider">
                        {new Date(notif.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="w-[1px] h-[30px] bg-white/10 mx-2" />

        <div className="text-right">
          <p className="text-[15px] font-semibold text-white leading-tight">{user?.first_name} {user?.last_name}</p>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] mt-0.5" style={{ color: '#e8724a' }}>
            {user?.role?.replace('_', ' ')}
          </p>
        </div>
        <button onClick={handleLogout}
          className="px-5 py-2.5 rounded-xl text-white text-[13px] font-semibold transition-all duration-200"
          style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)' }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(232,114,74,0.18)'}
          onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.07)'}>
          Logout
        </button>
      </div>
    </header>
  );
}
