'use client';

export default function Navbar({ user, handleLogout }) {
  return (
    <header className="flex-shrink-0 h-[70px] flex items-center justify-between px-8"
      style={{ background: 'rgba(8,4,24,0.92)', borderBottom: '1px solid rgba(255,255,255,0.07)', backdropFilter: 'blur(12px)' }}>
      <img src="/back.png" alt="SSGI" className="h-[52px] w-auto object-contain" />
      <div className="flex items-center gap-4">
        <div className="text-right">
          <p className="text-[15px] font-semibold text-white leading-tight">{user?.first_name} {user?.last_name}</p>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] mt-0.5" style={{ color: '#e8724a' }}>
            {user?.role?.replace('_', ' ')}
          </p>
        </div>
        <button onClick={handleLogout}
          className="px-5 py-2.5 rounded-xl text-white text-[13px] font-semibold transition-all duration-200"
          style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)' }}
          onMouseEnter={e => e.currentTarget.style.background='rgba(232,114,74,0.18)'}
          onMouseLeave={e => e.currentTarget.style.background='rgba(255,255,255,0.07)'}>
          Logout
        </button>
      </div>
    </header>
  );
}
