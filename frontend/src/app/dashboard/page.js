'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { handleFetch } from '@/lib/api';

// Cyber Stealth Components
import CyberHeader from '@/components/dashboard/CyberHeader';
import JourneyView from '@/components/dashboard/JourneyView';
import RequestForm from '@/components/dashboard/RequestForm';
import DirectorInbox from '@/components/dashboard/DirectorInbox';
import ProgramManagerWorkspace from '@/components/dashboard/ProgramManagerWorkspace';
import StaffWorkspace from '@/components/dashboard/StaffWorkspace';
import RosterPanel from '@/components/dashboard/RosterPanel';
import ForcePasswordChangeOverlay from '@/components/dashboard/ForcePasswordChangeOverlay';

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Default to the journey view as the main dashboard focus
  const [activeTab, setActiveTab] = useState('journey'); 

  const fetchUser = async () => {
    try {
      const data = await handleFetch('/me');
      setUser(data);
      if (data.role === 'director' || data.role === 'admin') {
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F0F11]">
      <div className="w-11 h-11 border-[3px] border-white/10 border-t-[#E9ED2B] rounded-full animate-spin" />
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
      
      {/* ── Full-screen app shell with Cyber Stealth theme ── */}
      <div className="fixed inset-0 z-10 flex flex-col font-sans bg-[#0F0F11] overflow-hidden text-white selection:bg-[#E9ED2B] selection:text-black">
        
        {/* Ambient Glows */}
        <div className="ambient-glow glow-top-right"></div>
        <div className="ambient-glow glow-bottom-left"></div>

        {/* ══ HEADER (Floating No-Fluff Nav) ══ */}
        <CyberHeader activeTab={activeTab} setActiveTab={setActiveTab} user={user} />

        {/* ══ MAIN CANVAS ══ */}
        <main className="flex-1 overflow-y-auto w-full max-w-[1400px] mx-auto px-10">
          {activeTab === 'journey' && <JourneyView user={user} />}
          {activeTab === 'new_request' && <RequestForm user={user} />}
          {activeTab === 'inbox' && <DirectorInbox user={user} isArchive={false} />}
          {activeTab === 'history' && <DirectorInbox user={user} isArchive={true} />}
          {activeTab === 'roster' && <RosterPanel user={user} />}
          {activeTab.startsWith('pm_') && <ProgramManagerWorkspace user={user} activeTab={activeTab} />}
          {activeTab.startsWith('staff_') && <StaffWorkspace user={user} activeTab={activeTab} />}
        </main>
      </div>
    </>
  );
}
