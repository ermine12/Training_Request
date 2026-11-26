import React, { useState, useEffect, useRef } from 'react';
import { handleFetch } from '@/lib/api';

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const dropdownRef = useRef(null);

  const fetchNotifications = async (showLoader = true) => {
    if (showLoader) setLoading(true);
    try {
      const data = await handleFetch('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchNotifications();

    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchNotifications(false);
      }
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMarkAsRead = async (id) => {
    try {
      await handleFetch(`/notifications/${id}/read`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' }
      });
      // Optimistic UI update
      setNotifications(prev => prev.map(n => n.notif_id === id ? { ...n, is_read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error("Failed to mark as read", err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await handleFetch('/notifications/read-all', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' }
      });
      // Optimistic UI update
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error("Failed to mark all as read", err);
    }
  };

  const getNotificationIcon = (message) => {
    if (message.toLowerCase().includes('approved') || message.toLowerCase().includes('successful')) return '✅';
    if (message.toLowerCase().includes('rejected') || message.toLowerCase().includes('denied')) return '❌';
    if (message.toLowerCase().includes('chat') || message.toLowerCase().includes('message')) return '💬';
    if (message.toLowerCase().includes('assigned')) return '👤';
    if (message.toLowerCase().includes('signed') || message.toLowerCase().includes('agreement')) return '📝';
    return '🔔';
  };

  return (
    <div className="relative" ref={dropdownRef}>
      
      {/* THE BELL BUTTON */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={`relative flex items-center justify-center w-10 h-10 rounded-full transition-all duration-300 ${
          isOpen ? 'bg-white/10' : 'bg-transparent hover:bg-white/5'
        }`}
      >
        <svg 
          className={`w-5 h-5 transition-colors duration-300 ${unreadCount > 0 ? 'text-[#E9ED2B]' : 'text-[#8E8E93]'}`} 
          fill="none" viewBox="0 0 24 24" stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>

        {/* Unread Badge & Glow */}
        {unreadCount > 0 && (
          <>
            <div className="absolute top-2 right-2 w-2.5 h-2.5 bg-[#E9ED2B] rounded-full border-2 border-[#0F0F11]"></div>
            <div className="absolute inset-0 bg-[#E9ED2B]/20 blur-md rounded-full pointer-events-none"></div>
          </>
        )}
      </button>

      {/* DROPDOWN PANEL */}
      {isOpen && (
        <div className="absolute right-0 mt-3 w-[380px] bg-[#141417]/95 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-[0_10px_50px_rgba(0,0,0,0.8)] overflow-hidden z-50 animate-in fade-in slide-in-from-top-4 duration-200">
          
          <div className="flex justify-between items-center px-6 py-4 border-b border-white/10 bg-[#1A1A1D]/50">
            <h3 className="text-white font-black text-[15px] tracking-[0.5px]">Notifications</h3>
            {unreadCount > 0 && (
              <button 
                onClick={handleMarkAllAsRead}
                className="text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[1px] hover:text-[#E9ED2B] transition-colors"
              >
                Mark All as Read
              </button>
            )}
          </div>

          <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
            {loading ? (
              <div className="flex justify-center items-center py-10">
                 <div className="w-8 h-8 border-[2px] border-white/10 border-t-[#E9ED2B] rounded-full animate-spin" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="py-12 text-center">
                <svg className="w-10 h-10 text-white/20 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                <p className="text-[#8E8E93] text-[13px] font-medium">You&apos;re all caught up.</p>
              </div>
            ) : (
              <div className="flex flex-col">
                {notifications.map(notif => (
                  <button
                    key={notif.notif_id}
                    onClick={() => !notif.is_read && handleMarkAsRead(notif.notif_id)}
                    className={`text-left p-5 border-b border-white/5 transition-colors flex gap-4 ${
                      notif.is_read ? 'opacity-60 hover:bg-white/5' : 'bg-white/5 hover:bg-white/10 relative'
                    }`}
                  >
                    {/* Unread indicator line */}
                    {!notif.is_read && (
                      <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#E9ED2B] shadow-[0_0_10px_rgba(233,237,43,0.5)]"></div>
                    )}
                    
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#1A1A1D] flex items-center justify-center text-sm border border-white/10 shadow-inner">
                      {getNotificationIcon(notif.message)}
                    </div>
                    
                    <div>
                      <p className={`text-[13px] leading-relaxed ${notif.is_read ? 'text-white/80' : 'text-white font-bold'}`}>
                        {notif.message}
                      </p>
                      <span className="text-[10px] text-[#8E8E93] font-bold tracking-wider mt-2 block">
                        {new Date(notif.created_at).toLocaleString()}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="p-3 border-t border-white/10 bg-[#1A1A1D]/50 text-center">
            <span className="text-[10px] font-extrabold text-white/30 uppercase tracking-[2px]">End of Notifications</span>
          </div>

        </div>
      )}

      {/* Global styles for custom scrollbar within this component scope */}
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.2); }
      `}} />
    </div>
  );
}
