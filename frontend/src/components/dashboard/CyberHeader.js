import React from 'react';
import Image from 'next/image';
import NotificationBell from './NotificationBell';

export default function CyberHeader({ activeTab, setActiveTab, user }) {
  return (
    <header className="relative z-50 flex items-center justify-between px-10 py-6">
      <div className="flex items-center h-10 w-[120px]">
        <img src="/back.png" alt="Logo" className="max-w-full brightness-0 invert opacity-80" />
      </div>

      <nav className="absolute left-1/2 -translate-x-1/2 flex bg-[#1A1A1D] p-1 rounded-full shadow-[inset_0_2px_5px_rgba(0,0,0,0.5)]">
        {user?.role === 'staff' ? (
          <>
            <button 
              onClick={() => setActiveTab('staff_active')}
              className={`px-8 py-2.5 rounded-full text-sm font-bold transition-all duration-200 ${
                activeTab === 'staff_active' ? 'bg-[#E9ED2B] text-black cursor-default' : 'text-[#8E8E93] hover:text-white'
              }`}
            >
              Negotiation Hub
            </button>
            <button 
              onClick={() => setActiveTab('staff_signature')}
              className={`px-8 py-2.5 rounded-full text-sm font-bold transition-all duration-200 ${
                activeTab === 'staff_signature' ? 'bg-[#E9ED2B] text-black cursor-default' : 'text-[#8E8E93] hover:text-white'
              }`}
            >
              Awaiting Signature
            </button>
            <button 
              onClick={() => setActiveTab('staff_history')}
              className={`px-8 py-2.5 rounded-full text-sm font-bold transition-all duration-200 ${
                activeTab === 'staff_history' ? 'bg-[#E9ED2B] text-black cursor-default' : 'text-[#8E8E93] hover:text-white'
              }`}
            >
              Completed
            </button>
          </>
        ) : user?.role === 'program_manager' ? (
          <>
            <button 
              onClick={() => setActiveTab('pm_assign')}
              className={`px-8 py-2.5 rounded-full text-sm font-bold transition-all duration-200 ${
                activeTab === 'pm_assign' ? 'bg-[#E9ED2B] text-black cursor-default' : 'text-[#8E8E93] hover:text-white'
              }`}
            >
              Assignment Desk
            </button>
            <button 
              onClick={() => setActiveTab('pm_active')}
              className={`px-8 py-2.5 rounded-full text-sm font-bold transition-all duration-200 ${
                activeTab === 'pm_active' ? 'bg-[#E9ED2B] text-black cursor-default' : 'text-[#8E8E93] hover:text-white'
              }`}
            >
              Active Missions
            </button>
            <button 
              onClick={() => setActiveTab('pm_final')}
              className={`px-8 py-2.5 rounded-full text-sm font-bold transition-all duration-200 ${
                activeTab === 'pm_final' ? 'bg-[#E9ED2B] text-black cursor-default' : 'text-[#8E8E93] hover:text-white'
              }`}
            >
              Final Clearance
            </button>
            <button 
              onClick={() => setActiveTab('roster')}
              className={`px-8 py-2.5 rounded-full text-sm font-bold transition-all duration-200 ${
                activeTab === 'roster' ? 'bg-[#E9ED2B] text-black cursor-default' : 'text-[#8E8E93] hover:text-white'
              }`}
            >
              Agency Roster
            </button>
          </>
        ) : (user?.role === 'director' || user?.role === 'admin') ? (
          <>
            <button 
              onClick={() => setActiveTab('inbox')}
              className={`px-8 py-2.5 rounded-full text-sm font-bold transition-all duration-200 ${
                activeTab === 'inbox' 
                  ? 'bg-[#E9ED2B] text-black cursor-default' 
                  : 'text-[#8E8E93] hover:text-white'
              }`}
            >
              Pending Inbox
            </button>
            <button 
              onClick={() => setActiveTab('history')}
              className={`px-8 py-2.5 rounded-full text-sm font-bold transition-all duration-200 ${
                activeTab === 'history' 
                  ? 'bg-[#E9ED2B] text-black cursor-default' 
                  : 'text-[#8E8E93] hover:text-white'
              }`}
            >
              Archive
            </button>
            <button 
              onClick={() => setActiveTab('roster')}
              className={`px-8 py-2.5 rounded-full text-sm font-bold transition-all duration-200 ${
                activeTab === 'roster' ? 'bg-[#E9ED2B] text-black cursor-default' : 'text-[#8E8E93] hover:text-white'
              }`}
            >
              Agency Roster
            </button>
          </>
        ) : (
          <>
            <button 
              onClick={() => setActiveTab('new_request')}
              className={`px-8 py-2.5 rounded-full text-sm font-bold transition-all duration-200 ${
                activeTab === 'new_request' 
                  ? 'bg-[#E9ED2B] text-black cursor-default' 
                  : 'text-[#8E8E93] hover:text-white'
              }`}
            >
              New Request
            </button>
            <button 
              onClick={() => setActiveTab('journey')}
              className={`px-8 py-2.5 rounded-full text-sm font-bold transition-all duration-200 ${
                activeTab === 'journey' 
                  ? 'bg-[#E9ED2B] text-black cursor-default' 
                  : 'text-[#8E8E93] hover:text-white'
              }`}
            >
              My Journey
            </button>
          </>
        )}
      </nav>

      <div className="flex items-center gap-6">
        <NotificationBell />
        <div className="flex items-center gap-4">
          <div className="text-right">
            <strong className="block text-sm text-white">{user?.first_name || 'test'} {user?.last_name || 'test'}</strong>
            {user?.role && user.role !== 'client' && (
              <span className="text-[10px] tracking-[2px] text-[#8E8E93] uppercase">
                {user.role.replace(/_/g, ' ')}
              </span>
            )}
          </div>
          <div className="flex items-center justify-center w-10 h-10 rounded-full bg-[#2A2A2D] text-[#E9ED2B] font-bold text-sm">
            {user?.first_name ? user.first_name.charAt(0).toUpperCase() : 'T'}
            {user?.last_name ? user.last_name.charAt(0).toUpperCase() : 'T'}
          </div>
        </div>
      </div>
    </header>
  );
}
