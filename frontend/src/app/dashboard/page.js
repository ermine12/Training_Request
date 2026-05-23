'use client';

import { useState, useEffect } from 'react';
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

function DashboardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [prefilledProgram, setPrefilledProgram] = useState(null);
  
  // Default to the journey view as the main dashboard focus
  const [activeTab, setActiveTab] = useState('journey'); 

  const fetchUser = async () => {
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
      } else if (data.role === 'director' || data.role === 'admin') {
        setActiveTab('inbox');
      } else if (data.role === 'program_manager') {
        setActiveTab('pm_assign');
      } else if (data.role === 'staff') {
        setActiveTab('staff_active');
      }
    } catch { 
      localStorage.removeItem('token'); 
      router.push('/login'); 
    } finally { 
      setLoading(false); 
    }
  };

  useEffect(() => {
    fetchUser();
  }, [router]);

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
      
      {/* ── Full-screen app shell with Luxury White theme ── */}
      <div className="fixed inset-0 z-10 flex flex-col font-sans bg-[#f8f9fa] overflow-hidden text-[#0f172a]">
        
        {/* ══ HEADER (Clean White Nav) ══ */}
        <CyberHeader activeTab={activeTab} setActiveTab={setActiveTab} user={user} />

        {/* ══ MAIN CANVAS ══ */}
        <main className="flex-1 overflow-y-auto w-full max-w-[1400px] mx-auto px-10">
          {activeTab === 'journey' && <JourneyView user={user} />}
          {activeTab === 'new_request' && <RequestForm user={user} prefilledProgramId={prefilledProgram} />}
          {activeTab === 'inbox' && <DirectorInbox user={user} activeTab={activeTab} />}
          {activeTab === 'director_active' && <DirectorInbox user={user} activeTab={activeTab} />}
          {activeTab === 'history' && <DirectorInbox user={user} activeTab={activeTab} />}
          {activeTab === 'director_escalations' && <DirectorEscalationPanel user={user} />}
          {activeTab === 'analytics' && <AnalyticsDashboard user={user} />}
          {activeTab === 'admin_programs' && <AdminProgramsPanel user={user} />}
          {activeTab === 'roster' && <RosterPanel user={user} />}
          {activeTab.startsWith('pm_') && <ProgramManagerWorkspace user={user} activeTab={activeTab} />}
          {activeTab.startsWith('staff_') && <StaffWorkspace user={user} activeTab={activeTab} />}
        </main>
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
