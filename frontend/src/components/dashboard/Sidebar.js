'use client';

const ALL_NAV_ITEMS = [
  { label: 'Dashboard', id: 'dashboard', roles: ['admin', 'client', 'director', 'program_manager', 'staff'], icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg> },
  { label: 'Requests',  id: 'requests',  roles: ['client'], icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg> },
  { label: 'Inbox',     id: 'inbox',  roles: ['director', 'program_manager', 'staff'], icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg> },
  { label: 'Users',     id: 'users',     roles: ['admin','director','program_manager'], icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg> },
  { label: 'Reports',   id: 'reports',   roles: ['director', 'program_manager', 'staff'], icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M18 20V10M12 20V4M6 20v-6"/></svg> },
  { label: 'Settings',  id: 'settings',  roles: ['admin', 'client', 'director', 'program_manager', 'staff'], icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg> },
];

export default function Sidebar({ activeNav, setActiveNav, user }) {
  return (
    <aside className="w-[220px] flex-shrink-0 flex flex-col py-7 px-3"
      style={{ background: 'rgba(8,4,24,0.93)', borderRight: '1px solid rgba(255,255,255,0.06)' }}>

      <nav className="flex-1 flex flex-col gap-0.5">
        {ALL_NAV_ITEMS.filter(item => item.roles.includes(user?.role || 'client')).map(item => {
          const isActive = activeNav === item.id;
          return (
            <button key={item.id} onClick={() => setActiveNav(item.id)}
              className="w-full flex items-center gap-3.5 px-4 py-[11px] rounded-xl text-[13.5px] font-medium transition-all duration-150 text-left"
              style={{
                background: isActive ? 'rgba(232,114,74,0.15)' : 'transparent',
                border: isActive ? '1px solid rgba(232,114,74,0.25)' : '1px solid transparent',
                color: isActive ? 'white' : 'rgba(255,255,255,0.38)',
              }}>
              <span style={{ color: isActive ? '#e8724a' : 'rgba(255,255,255,0.25)' }}>{item.icon}</span>
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Bottom user profile strip */}
      <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }} className="pt-5 space-y-0.5">
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)' }}>
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-bold text-white flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #e8724a 0%, #7a2020 100%)' }}>
            {user?.first_name?.[0]}{user?.last_name?.[0]}
          </div>
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold text-white truncate">{user?.first_name} {user?.last_name}</p>
            <p className="text-[11px] truncate" style={{ color: 'rgba(255,255,255,0.3)' }}>{user?.email}</p>
          </div>
        </div>
        <button className="w-full flex items-center gap-3.5 px-4 py-[11px] rounded-xl text-[13px] font-medium transition-all duration-150 text-left"
          style={{ color: 'rgba(255,255,255,0.28)', border: '1px solid transparent' }}>
          <svg width="17" height="17" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" style={{ color: 'rgba(255,255,255,0.2)' }}>
            <circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>
          </svg>
          Help &amp; Support
        </button>
      </div>
    </aside>
  );
}
