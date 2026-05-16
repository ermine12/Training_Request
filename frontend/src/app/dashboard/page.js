'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { handleFetch } from '@/lib/api';
import StarryBackground from '@/components/StarryBackground';

// Dashboard Components
import Navbar from '@/components/dashboard/Navbar';
import Sidebar from '@/components/dashboard/Sidebar';
import UserManagement from '@/components/dashboard/UserManagement';
import SettingsView from '@/components/dashboard/SettingsView';
import ForcePasswordChange from '@/components/dashboard/ForcePasswordChange';
import RequestsView from '@/components/dashboard/RequestsView';
import DirectorInbox from '@/components/dashboard/DirectorInbox';

const GLASS = {
  background: 'rgba(60, 40, 120, 0.22)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: '1px solid rgba(255,255,255,0.13)',
  boxShadow: '0 20px 60px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.15)',
};

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeNav, setActiveNav] = useState('dashboard');

  useEffect(() => {
    (async () => {
      try {
        const data = await handleFetch('/me');
        setUser(data);
      } catch { 
        localStorage.removeItem('token'); 
        router.push('/login'); 
      } finally { 
        setLoading(false); 
      }
    })();
  }, [router]);

  const handleLogout = () => { 
    localStorage.removeItem('token'); 
    router.push('/login'); 
  };

  const getAvailableRoles = () => {
    if (!user) return [];
    if (user.role === 'admin') return ['director', 'program_manager', 'staff'];
    if (user.role === 'director') return ['program_manager', 'staff'];
    if (user.role === 'program_manager') return ['staff'];
    return [];
  };

  if (loading || !user) return (
    <>
      <StarryBackground />
      <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(8,4,24,0.9)' }}>
        <div className="w-11 h-11 border-[3px] border-white/10 border-t-[#e8724a] rounded-full animate-spin" />
      </div>
    </>
  );

  if (user.requires_password_change) {
    return (
      <>
        <StarryBackground />
        <ForcePasswordChange user={user} setUser={setUser} />
      </>
    );
  }

  const availableRoles = getAvailableRoles();
  const canCreateUsers = availableRoles.length > 0;

  return (
    <>
      <StarryBackground />

      <style>{`
        * { scrollbar-width: thin; scrollbar-color: rgba(232,114,74,0.4) transparent; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(232,114,74,0.4); border-radius: 99px; }
        .glass-input {
          width: 100%; padding: 11px 16px; border-radius: 10px;
          background: rgba(0,0,0,0.28); border: 1px solid rgba(255,255,255,0.12);
          color: white; font-size: 14px; outline: none; transition: border-color 0.2s;
        }
        .glass-input::placeholder { color: rgba(255,255,255,0.3); }
        .glass-input:focus { border-color: rgba(232,114,74,0.7); }
        .glass-input option { background: #1a1040; color: white; }
      `}</style>

      {/* ── Full-screen app shell ── */}
      <div className="fixed inset-0 z-10 flex flex-col font-sans">
        
        {/* ══ NAVBAR ══ */}
        <Navbar user={user} handleLogout={handleLogout} />

        {/* ══ BODY ══ */}
        <div className="flex flex-1 min-h-0 overflow-hidden">
          
          {/* ── SIDEBAR ── */}
          <Sidebar activeNav={activeNav} setActiveNav={setActiveNav} user={user} />

          {/* ── MAIN CONTENT — galaxy shows through here ── */}
          <main className="flex-1 overflow-y-auto">

            {/* ── Create Internal User ── */}
            {activeNav === 'users' && canCreateUsers && (
              <UserManagement setActiveNav={setActiveNav} availableRoles={availableRoles} />
            )}

            {/* ── Settings ── */}
            {activeNav === 'settings' && (
              <SettingsView setActiveNav={setActiveNav} user={user} setUser={setUser} />
            )}

            {/* ── Dashboard Home ── */}
            {activeNav === 'dashboard' && (
              <div className="p-8">
                <div className="max-w-[700px] mx-auto space-y-6">
                  {/* Welcome */}
                  <div>
                    <h1 className="text-[28px] font-bold text-white">
                      Good day, <span style={{ color: '#e8724a' }}>{user?.first_name}!</span>
                    </h1>
                    <p className="text-[13px] mt-1" style={{ color: 'rgba(255,255,255,0.35)' }}>{user?.email}</p>
                  </div>
                  {/* Stat cards */}
                  <div className="grid grid-cols-3 gap-4">
                    {[
                      { label: 'Total Requests', value: '—', color: '#e8724a' },
                      { label: 'Pending Approval', value: '—', color: '#d9933b' },
                      { label: 'Team Members', value: '—', color: '#818cf8' },
                    ].map(card => (
                      <div key={card.label} className="rounded-2xl p-6" style={GLASS}>
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] mb-3" style={{ color: 'rgba(255,255,255,0.38)' }}>{card.label}</p>
                        <p className="text-[40px] font-bold leading-none" style={{ color: card.color }}>{card.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ── Requests ── */}
            {activeNav === 'requests' && (
              <RequestsView user={user} />
            )}

            {/* ── Director Inbox ── */}
            {activeNav === 'inbox' && (
              <DirectorInbox user={user} />
            )}

            {/* Placeholder pages */}
            {['reports'].includes(activeNav) && (
              <div className="flex items-center justify-center min-h-full">
                <p className="text-[12px] font-bold uppercase tracking-[0.25em]" style={{ color: 'rgba(255,255,255,0.18)' }}>
                  {activeNav.charAt(0).toUpperCase() + activeNav.slice(1)} — Coming Soon
                </p>
              </div>
            )}

          </main>
        </div>
      </div>
    </>
  );
}
