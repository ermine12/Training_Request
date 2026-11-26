'use client';
import Image from 'next/image';
import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { handleFetch } from '@/lib/api';

export default function CyberHeader({ activeTab, setActiveTab, user }) {
  const router = useRouter();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const getTabClass = (tabName) => activeTab === tabName ? 'on' : '';

  // Load and apply theme from localStorage on mount
  useEffect(() => {
    const savedTheme = localStorage.getItem('app-theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  const toggleTheme = () => {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const nextTheme = current === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', nextTheme);
    localStorage.setItem('app-theme', nextTheme);
  };

  const fetchNotifications = async () => {
    try {
      const data = await handleFetch('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (e) {
      console.error('Notifications fetch failed', e);
    }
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
    fetchNotifications();
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchNotifications();
      }
    }, 15000); // poll every 15s
    return () => clearInterval(interval);
  }, []);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignOut = () => {
    localStorage.removeItem('token');
    window.location.href = '/login';
  };

  return (
    <nav className="topnav relative z-50">
      <a href="#" className="tn-logo" onClick={(e) => e.preventDefault()} style={{ padding: 0, background: 'none', border: 'none' }}>
        <Image width={501} height={498} sizes="100px"
          src="/logo-transparent.png"
          alt="SSGI"
          style={{ height: '60px', width: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.05))' }}
        />
      </a>

      <ul className="tn-nav">
        {user?.role === 'staff' ? (
          <>
            <li><button onClick={() => setActiveTab('staff_active')} className={getTabClass('staff_active')}>Discussion Hub</button></li>
            <li><button onClick={() => setActiveTab('staff_submit')} className={getTabClass('staff_submit')}>Submit Clearance</button></li>
            <li><button onClick={() => setActiveTab('staff_history')} className={getTabClass('staff_history')}>Completed</button></li>
          </>
        ) : user?.role === 'program_manager' ? (
          <>
          <li><button onClick={() => setActiveTab('pm_assign')} className={getTabClass('pm_assign')}>Assignment</button></li>
            <li><button onClick={() => setActiveTab('pm_active')} className={getTabClass('pm_active')}>Active</button></li>
            <li><button onClick={() => setActiveTab('pm_final')} className={getTabClass('pm_final')}>Clearance</button></li>
            <li><button onClick={() => setActiveTab('pm_history')} className={getTabClass('pm_history')}>History</button></li>
            {/* <li><button onClick={() => setActiveTab('pm_escalations')} className={getTabClass('pm_escalations')}>Escalations</button></li> */}
            <li><button onClick={() => setActiveTab('analytics')} className={getTabClass('analytics')}>Analytics</button></li>
            <li><button onClick={() => setActiveTab('admin_programs')} className={getTabClass('admin_programs')}>Programs</button></li>
            <li><button onClick={() => setActiveTab('roster')} className={getTabClass('roster')}>Roster</button></li>
          </>
        ) : user?.role === 'admin' ? (
          <>
            <li><button onClick={() => setActiveTab('analytics')} className={getTabClass('analytics')}>Overview & Analytics</button></li>
            <li><button onClick={() => setActiveTab('admin_programs')} className={getTabClass('admin_programs')}>Programs</button></li>
            <li><button onClick={() => setActiveTab('roster')} className={getTabClass('roster')}>User Roster</button></li>
          </>
        ) : user?.role === 'director' ? (
          <>
            <li><button onClick={() => setActiveTab('inbox')} className={getTabClass('inbox')}>Inbox</button></li>
            <li><button onClick={() => setActiveTab('director_active')} className={getTabClass('director_active')}>Active</button></li>
            <li><button onClick={() => setActiveTab('history')} className={getTabClass('history')}>Archive</button></li>
            {/* <li><button onClick={() => setActiveTab('director_escalations')} className={getTabClass('director_escalations')}>Escalations</button></li> */}
            <li><button onClick={() => setActiveTab('analytics')} className={getTabClass('analytics')}>Analytics</button></li>
            <li><button onClick={() => setActiveTab('admin_programs')} className={getTabClass('admin_programs')}>Programs</button></li>
            <li><button onClick={() => setActiveTab('roster')} className={getTabClass('roster')}>Roster</button></li>
          </>
        ) : (
          <>
            <li><button onClick={() => setActiveTab('new_request')} className={getTabClass('new_request')}>New Request</button></li>
            <li><button onClick={() => setActiveTab('journey')} className={getTabClass('journey')}>My Journey</button></li>
          </>
        )}
      </ul>

      <div className="tn-right">
        {/* NOTIFICATION BELL */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => { setShowNotifications(v => !v); if (!showNotifications) fetchNotifications(); }}
            className="tn-bell relative"
            title="Notifications"
          >
            <svg viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[var(--dash-red)] text-white text-[9px] font-bold flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 top-full mt-2 w-[340px] bg-[var(--dash-surface)] border border-[var(--dash-border)] shadow-2xl z-[999] rounded-sm overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--dash-border)]">
                <span className="text-[11px] font-bold uppercase tracking-[2px] text-[var(--dash-ink)]">Notifications</span>
                {unreadCount > 0 && (
                  <button onClick={markAllRead} className="text-[10px] text-[var(--dash-gold)] hover:opacity-80 font-bold uppercase tracking-wider">
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-[360px] overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="py-10 text-center text-[12px] text-[var(--dash-ink3)]">No notifications yet.</div>
                ) : (
                  notifications.map(n => (
                    <div
                      key={n.notif_id}
                      onClick={() => !n.is_read && markOneRead(n.notif_id)}
                      className={`px-4 py-3 border-b border-[var(--dash-border)] cursor-pointer hover:bg-[var(--dash-surface2)] transition-colors ${!n.is_read ? 'bg-[var(--dash-surface2)]' : ''}`}
                    >
                      <div className="flex items-start gap-2">
                        {!n.is_read && <div className="w-1.5 h-1.5 rounded-full bg-[var(--dash-gold)] mt-1.5 shrink-0" />}
                        <div className={!n.is_read ? '' : 'ml-3.5'}>
                          <p className="text-[12px] font-bold text-[var(--dash-ink)] mb-0.5">{n.title}</p>
                          <p className="text-[11px] text-[var(--dash-ink3)] leading-relaxed">{n.message}</p>
                          <p className="text-[10px] text-[var(--dash-ink3)] mt-1 opacity-60">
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

        <div className="tn-toggle" onClick={toggleTheme} title="Toggle Theme">
          <svg viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
        </div>
        <div className="tn-user">
          <div className="tn-uname">{user?.first_name || 'User'} {user?.last_name || ''}</div>
          <div className="tn-role">{user?.role ? user.role.replace(/_/g, ' ') : 'Guest'}</div>
        </div>

        {/* Avatar with Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <div
            className="tn-av"
            onClick={() => setShowProfileMenu(v => !v)}
            title="Profile"
            style={{ cursor: 'pointer', overflow: 'hidden', padding: 0 }}
          >
            {user?.profile_picture ? (
              <Image unoptimized width={96} height={96}
                src={user.profile_picture}
                alt="Profile"
                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
              />
            ) : (
              <>
                {user?.first_name ? user.first_name.charAt(0).toUpperCase() : 'U'}
                {user?.last_name ? user.last_name.charAt(0).toUpperCase() : ''}
              </>
            )}
          </div>

          {showProfileMenu && (
            <div style={{
              position: 'absolute', right: 0, top: 'calc(100% + 10px)',
              minWidth: '200px', background: 'var(--dash-surface)',
              border: '1px solid var(--dash-border)', borderRadius: '8px',
              boxShadow: '0 8px 30px rgba(0,0,0,0.35)', zIndex: 999, overflow: 'hidden'
            }}>
              {/* User info header */}
              <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--dash-border)' }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--dash-ink)' }}>
                  {user?.first_name} {user?.last_name}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--dash-ink3)', marginTop: '2px', textTransform: 'capitalize' }}>
                  {user?.role?.replace(/_/g, ' ')}
                </div>
              </div>

              {/* My Profile */}
              <button
                onClick={() => { setShowProfileMenu(false); setActiveTab('profile'); }}
                style={{
                  width: '100%', textAlign: 'left', padding: '11px 16px',
                  background: 'none', border: 'none', cursor: 'pointer',
                  fontSize: '13px', fontWeight: 600, color: 'var(--dash-ink)',
                  display: 'flex', alignItems: 'center', gap: '10px',
                  transition: 'background 0.15s'
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--dash-surface2)'}
                onMouseLeave={e => e.currentTarget.style.background = 'none'}
              >
                <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                My Profile
              </button>

              {/* Divider */}
              <div style={{ height: '1px', background: 'var(--dash-border)', margin: '0' }} />

              {/* Sign Out */}
              <button
                onClick={() => { setShowProfileMenu(false); handleSignOut(); }}
                style={{
                  width: '100%', textAlign: 'left', padding: '11px 16px',
                  background: 'none', border: 'none', cursor: 'pointer',
                  fontSize: '13px', fontWeight: 600, color: '#ef4444',
                  display: 'flex', alignItems: 'center', gap: '10px',
                  transition: 'background 0.15s'
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.08)'}
                onMouseLeave={e => e.currentTarget.style.background = 'none'}
              >
                <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
