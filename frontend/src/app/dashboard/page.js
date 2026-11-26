'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { handleFetch } from '@/lib/api';
import { Suspense } from 'react';

// Cyber Stealth Components
import CyberHeader from '@/components/dashboard/CyberHeader';
import JourneyView from '@/components/dashboard/JourneyView';
import RequestForm from '@/components/dashboard/RequestForm';
import DirectorInbox from '@/components/dashboard/DirectorInbox';
import ProgramManagerWorkspace from '@/components/dashboard/ProgramManagerWorkspace';
import StaffWorkspace from '@/components/dashboard/StaffWorkspace';
import RosterPanel from '@/components/dashboard/RosterPanel';
import ForcePasswordChangeOverlay from '@/components/dashboard/ForcePasswordChangeOverlay';
import DirectorEscalationPanel from '@/components/dashboard/DirectorEscalationPanel';
import AnalyticsDashboard from '@/components/dashboard/AnalyticsDashboard';
import AdminProgramsPanel from '@/components/dashboard/AdminProgramsPanel';
import DashboardProfile from '@/components/dashboard/DashboardProfile';

function DashboardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [prefilledProgram, setPrefilledProgram] = useState(null);
  
  // Read role from JWT immediately so we never flash the wrong view
  const getInitialTab = () => {
    if (typeof window === 'undefined') return 'journey';
    const token = localStorage.getItem('token');
    if (!token) return 'journey';
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const role = payload.role;
      if (role === 'admin') return 'analytics';
      if (role === 'director') return 'inbox';
      if (role === 'program_manager') return 'pm_assign';
      if (role === 'staff') return 'staff_active';
    } catch {}
    return 'journey'; // client default
  };

  const [activeTab, setActiveTab] = useState(getInitialTab); 

  const fetchUser = useCallback(async () => {
    try {
      const data = await handleFetch('/me');
      setUser(data);

      // Check URL params for Quick Apply redirect from landing page
      const tabParam = searchParams.get('tab');
      const programParam = searchParams.get('program');

      if (tabParam === 'new_request' && data.role === 'client') {
        setActiveTab('new_request');
        if (programParam) {
          setPrefilledProgram(programParam);
        }
      }
    } catch { 
      localStorage.removeItem('token'); 
      router.push('/login'); 
    } finally { 
      setLoading(false); 
    }
  }, [router, searchParams]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  if (loading || !user) return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#f8f9fa]">
      <div className="w-10 h-10 border-[3px] border-[#0f172a]/10 border-t-[#0f172a] rounded-full animate-spin" />
    </div>
  );

  return (
    <>
      {user.requires_password_change && (
        <ForcePasswordChangeOverlay 
          user={user} 
          onComplete={fetchUser} 
        />
      )}
      
      {/* ── Full-screen app shell with Dashboard Theme ── */}
      <div className="dashboard-theme fixed inset-0 z-10 flex flex-col font-sans overflow-hidden">
        
        {/* ══ HEADER (Top Nav) ══ */}
        <CyberHeader activeTab={activeTab} setActiveTab={setActiveTab} user={user} />

        {/* ══ MAIN LAYOUT ══ */}
        <div className="dash-layout">
          {activeTab === 'journey' && <div className="dash-main px-10 py-6"><JourneyView user={user} /></div>}
          {activeTab === 'new_request' && <div className="dash-main px-10 py-6"><RequestForm user={user} prefilledProgramId={prefilledProgram} /></div>}
          
          {(activeTab === 'inbox' || activeTab === 'director_active' || activeTab === 'history' || activeTab === 'director_escalations') && <DirectorInbox user={user} activeTab={activeTab} />}
          
          {activeTab === 'analytics' && <div className="dash-main px-10 py-6"><AnalyticsDashboard user={user} /></div>}
          {activeTab === 'admin_programs' && <div className="dash-main px-10 py-6"><AdminProgramsPanel user={user} /></div>}
          {activeTab === 'roster' && <div className="dash-main px-10 py-6"><RosterPanel user={user} /></div>}
          {activeTab === 'profile' && <DashboardProfile user={user} onProfileUpdated={fetchUser} />}
          
          {activeTab.startsWith('pm_') && <ProgramManagerWorkspace user={user} activeTab={activeTab} />}
          {activeTab.startsWith('staff_') && <StaffWorkspace user={user} activeTab={activeTab} setActiveTab={setActiveTab} />}
        </div>
      </div>
    </>
  );
}

export default function Dashboard() {
  return (
    <Suspense fallback={
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#f8f9fa]">
        <div className="w-10 h-10 border-[3px] border-[#0f172a]/10 border-t-[#0f172a] rounded-full animate-spin" />
      </div>
    }>
      <DashboardInner />
    </Suspense>
  );
}
