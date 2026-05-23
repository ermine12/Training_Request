import React from 'react';
import Image from 'next/image';
import NotificationBell from './NotificationBell';

export default function CyberHeader({ activeTab, setActiveTab, user }) {
  const getTabClass = (tabName) => {
    const isActive = activeTab === tabName;
    return `px-6 py-2 text-xs font-bold uppercase tracking-[1.5px] transition-colors duration-300 h-full border-b-[3px] flex items-center ${
      isActive 
        ? 'text-[#0f172a] border-[#0f172a]' 
        : 'text-gray-400 border-transparent hover:text-[#0f172a]'
    }`;
  };

  return (
    <header className="relative z-50 flex items-center justify-between px-10 h-20 bg-white border-b border-gray-200 shadow-sm shrink-0">
      {/* Logo */}
      <div className="flex items-center h-10 w-[120px]">
        <img src="/back.png" alt="Logo" className="max-w-full object-contain" />
      </div>

      {/* Navigation */}
      <nav className="flex space-x-2 h-full items-end pt-1">
        {user?.role === 'staff' ? (
          <>
            <button onClick={() => setActiveTab('staff_active')} className={getTabClass('staff_active')}>Negotiation Hub</button>
            <button onClick={() => setActiveTab('staff_signature')} className={getTabClass('staff_signature')}>Awaiting Signature</button>
            <button onClick={() => setActiveTab('staff_history')} className={getTabClass('staff_history')}>Completed</button>
          </>
        ) : user?.role === 'program_manager' ? (
          <>
            <button onClick={() => setActiveTab('pm_assign')} className={getTabClass('pm_assign')}>Assignment Desk</button>
            <button onClick={() => setActiveTab('pm_active')} className={getTabClass('pm_active')}>Active Missions</button>
            <button onClick={() => setActiveTab('pm_final')} className={getTabClass('pm_final')}>Final Clearance</button>
            <button onClick={() => setActiveTab('pm_escalations')} className={getTabClass('pm_escalations')}>Escalations</button>
            <button onClick={() => setActiveTab('analytics')} className={getTabClass('analytics')}>Analytics</button>
            <button onClick={() => setActiveTab('admin_programs')} className={getTabClass('admin_programs')}>Programs</button>
            <button onClick={() => setActiveTab('roster')} className={getTabClass('roster')}>Agency Roster</button>
          </>
        ) : (user?.role === 'director' || user?.role === 'admin') ? (
          <>
            <button onClick={() => setActiveTab('inbox')} className={getTabClass('inbox')}>Pending Inbox</button>
            <button onClick={() => setActiveTab('director_active')} className={getTabClass('director_active')}>Active Missions</button>
            <button onClick={() => setActiveTab('history')} className={getTabClass('history')}>Archive</button>
            <button onClick={() => setActiveTab('director_escalations')} className={getTabClass('director_escalations')}>Escalations</button>
            <button onClick={() => setActiveTab('analytics')} className={getTabClass('analytics')}>Analytics</button>
            <button onClick={() => setActiveTab('admin_programs')} className={getTabClass('admin_programs')}>Programs</button>
            <button onClick={() => setActiveTab('roster')} className={getTabClass('roster')}>Agency Roster</button>
          </>
        ) : (
          <>
            <button onClick={() => setActiveTab('new_request')} className={getTabClass('new_request')}>New Request</button>
            <button onClick={() => setActiveTab('journey')} className={getTabClass('journey')}>My Journey</button>
          </>
        )}
      </nav>

      {/* User Actions */}
      <div className="flex items-center gap-6">
        <NotificationBell />
        <div className="flex items-center gap-4">
          <div className="text-right">
            <strong className="block text-sm text-[#0f172a] font-semibold">{user?.first_name || 'User'} {user?.last_name || ''}</strong>
            {user?.role && user.role !== 'client' && (
              <span className="text-[10px] tracking-[2px] text-gray-400 uppercase font-bold">
                {user.role.replace(/_/g, ' ')}
              </span>
            )}
          </div>
          <div className="flex items-center justify-center w-10 h-10 rounded-full bg-[#f8f9fa] border border-gray-200 text-[#0f172a] font-bold text-sm">
            {user?.first_name ? user.first_name.charAt(0).toUpperCase() : 'U'}
            {user?.last_name ? user.last_name.charAt(0).toUpperCase() : ''}
          </div>
        </div>
      </div>
    </header>
  );
}
