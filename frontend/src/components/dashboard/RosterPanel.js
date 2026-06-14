import React, { useState, useEffect } from 'react';
import { handleFetch } from '@/lib/api';

export default function RosterPanel({ user }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Form State
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone_number: '',
    email: '',
    role: '',
    password: ''
  });
  
  const [actionLoading, setActionLoading] = useState(false);
  const [successData, setSuccessData] = useState(null);
  const [updateMessage, setUpdateMessage] = useState('');

  // Available roles to create based on hierarchy
  const availableRoles = [];
  if (user?.role === 'admin') {
    availableRoles.push('director', 'program_manager', 'staff');
  } else if (user?.role === 'director') {
    availableRoles.push('program_manager', 'staff');
  } else if (user?.role === 'program_manager') {
    availableRoles.push('staff');
  }

  // Set default role selection
  useEffect(() => {
    if (availableRoles.length > 0 && !formData.role) {
      setFormData(prev => ({ ...prev, role: availableRoles[0] }));
    }
  }, [user, availableRoles, formData.role]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await handleFetch('/admin/users');
      setUsers(data.users || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleUpdateUser = async (userId, updates) => {
    setError('');
    setUpdateMessage('');
    try {
      const data = await handleFetch(`/admin/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      setUsers(users.map(u => u.user_id === userId ? { ...u, ...data.user } : u));
      setUpdateMessage(data.message);
      setTimeout(() => setUpdateMessage(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessData(null);
    setActionLoading(true);

    try {
      const payload = { ...formData };
      if (!payload.password) delete payload.password; // Trigger backend auto-generation

      const data = await handleFetch('/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      setSuccessData({
        user: data.user,
        message: data.message || 'User successfully created!',
        generated_password: data.generated_password
      });

      // Clear form except role
      setFormData({
        first_name: '',
        last_name: '',
        phone_number: '',
        email: '',
        role: formData.role,
        password: ''
      });

      await fetchUsers(); // Refresh the list
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="flex w-full h-full gap-8 px-10">
      
      {/* LEFT: ROSTER TABLE */}
      {user?.role === 'admin' && (
        <section className="flex-1 flex flex-col h-full bg-[#111114] border border-white/10 rounded-3xl p-8 relative overflow-hidden">
        {/* Glow effect */}
        <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-[#E9ED2B]/5 rounded-full blur-[100px] pointer-events-none" />
        
        <div className="flex justify-between items-center mb-8 relative z-10">
          <div>
            <h2 className="text-2xl font-black text-white tracking-[-0.5px]">Agency Roster</h2>
            <p className="text-[#8E8E93] text-sm mt-1">Manage personnel and assignments</p>
          </div>
          <div className="flex items-center gap-4">
            {updateMessage && (
              <div className="text-green-400 text-[12px] font-bold bg-green-400/10 px-3 py-1.5 rounded-lg border border-green-400/20">
                {updateMessage}
              </div>
            )}
            <div className="text-[#E9ED2B] text-[11px] font-extrabold uppercase tracking-[2px] bg-[#E9ED2B]/10 px-4 py-2 rounded-xl whitespace-nowrap">
              {users.filter(u => u.is_active).length} Active Users
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-1 items-center justify-center">
             <div className="w-10 h-10 border-[3px] border-white/10 border-t-[#E9ED2B] rounded-full animate-spin" />
          </div>
        ) : (
          <div className="overflow-y-auto custom-scrollbar pr-4 relative z-10 flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[2px]">
                  <th className="pb-4 pl-2">Name</th>
                  <th className="pb-4">Role</th>
                  <th className="pb-4">Email</th>
                  <th className="pb-4 text-right pr-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.user_id} className={`border-b border-white/5 transition-colors ${!u.is_active ? 'opacity-50' : 'hover:bg-white/5'}`}>
                    <td className="py-4 pl-2 font-bold text-white text-[14px]">
                      {u.first_name} {u.last_name}
                      {!u.is_active && <span className="ml-2 text-[9px] bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded uppercase tracking-wider">Inactive</span>}
                    </td>
                    <td className="py-4">
                      {user?.user_id === u.user_id ? (
                        <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-1 rounded ${
                          u.role === 'admin' ? 'bg-purple-500/20 text-purple-400' :
                          u.role === 'director' ? 'bg-blue-500/20 text-blue-400' :
                          u.role === 'program_manager' ? 'bg-[#E9ED2B]/20 text-[#E9ED2B]' :
                          u.role === 'staff' ? 'bg-green-500/20 text-green-400' :
                          'bg-white/10 text-white/60'
                        }`}>
                          {u.role.replace(/_/g, ' ')}
                        </span>
                      ) : (
                        <select 
                          value={u.role}
                          onChange={(e) => handleUpdateUser(u.user_id, { role: e.target.value })}
                          className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-1 rounded cursor-pointer outline-none appearance-none ${
                            u.role === 'admin' ? 'bg-purple-500/20 text-purple-400' :
                            u.role === 'director' ? 'bg-blue-500/20 text-blue-400' :
                            u.role === 'program_manager' ? 'bg-[#E9ED2B]/20 text-[#E9ED2B]' :
                            u.role === 'staff' ? 'bg-green-500/20 text-green-400' :
                            'bg-white/10 text-white/60'
                          }`}
                        >
                          {['admin', 'director', 'program_manager', 'staff', 'client'].map(r => (
                            <option key={r} value={r} className="bg-[#111114] text-white">{r.replace(/_/g, ' ')}</option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td className="py-4 text-[#8E8E93] text-[13px]">{u.email}</td>
                    <td className="py-4 pr-2 text-right">
                      {user?.user_id !== u.user_id && (
                        <button
                          onClick={() => handleUpdateUser(u.user_id, { is_active: !u.is_active })}
                          className={`text-[10px] font-bold px-3 py-1.5 rounded transition-colors ${
                            u.is_active 
                              ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20' 
                              : 'bg-green-500/10 text-green-400 hover:bg-green-500/20'
                          }`}
                        >
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        </section>
      )}

      {/* RIGHT: CREATE PERSONNEL FORM */}
      <section className={`flex flex-col h-full overflow-y-auto custom-scrollbar ${user?.role === 'admin' ? 'w-[450px]' : 'w-full max-w-2xl mx-auto'}`}>
        <div className="workspace-card rounded-3xl p-8 flex-1">
          <h3 className="text-xl font-black text-white mb-2">Onboard Personnel</h3>
          <p className="text-[#8E8E93] text-[13px] mb-6">Create new accounts or promote existing clients.</p>

          {error && (
            <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-[13px] font-semibold text-red-400">
              {error}
            </div>
          )}

          {successData && (
            <div className="mb-6 rounded-xl border border-green-500/30 bg-green-500/10 p-5">
              <h4 className="text-green-400 font-extrabold text-[14px] mb-2">{successData.message}</h4>
              <p className="text-white/80 text-[13px] mb-4">
                The account <strong className="text-white">{successData.user.email}</strong> is now registered as a <strong className="text-white uppercase text-[11px]">{successData.user.role.replace(/_/g, ' ')}</strong>.
              </p>
              
              {successData.generated_password && (
                <div className="bg-[#0A0A0C] border border-white/10 rounded-xl p-4">
                  <p className="text-[#8E8E93] text-[10px] font-extrabold uppercase tracking-[1px] mb-1">Temporary Password generated</p>
                  <p className="text-[#E9ED2B] text-[20px] font-mono font-bold tracking-widest">{successData.generated_password}</p>
                  <p className="text-red-400 text-[10px] uppercase font-bold mt-2">! They must change this on first login</p>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Select Role</label>
              <select
                required
                value={formData.role}
                onChange={(e) => setFormData({...formData, role: e.target.value})}
                className="w-full bg-[#1A1A1D] border border-white/10 text-white px-5 py-3.5 rounded-xl text-[14px] outline-none focus:border-[#E9ED2B] transition-colors appearance-none cursor-pointer"
              >
                {availableRoles.map(r => (
                  <option key={r} value={r}>{r.replace(/_/g, ' ').toUpperCase()}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">First Name</label>
                <input
                  type="text"
                  required
                  value={formData.first_name}
                  onChange={(e) => setFormData({...formData, first_name: e.target.value})}
                  className="w-full bg-[#1A1A1D] border border-white/10 text-white px-5 py-3.5 rounded-xl text-[14px] outline-none focus:border-[#E9ED2B] transition-colors"
                />
              </div>
              <div>
                <label className="block text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Last Name</label>
                <input
                  type="text"
                  required
                  value={formData.last_name}
                  onChange={(e) => setFormData({...formData, last_name: e.target.value})}
                  className="w-full bg-[#1A1A1D] border border-white/10 text-white px-5 py-3.5 rounded-xl text-[14px] outline-none focus:border-[#E9ED2B] transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Phone Number</label>
              <input
                type="tel"
                required
                value={formData.phone_number}
                onChange={(e) => setFormData({...formData, phone_number: e.target.value})}
                className="w-full bg-[#1A1A1D] border border-white/10 text-white px-5 py-3.5 rounded-xl text-[14px] outline-none focus:border-[#E9ED2B] transition-colors"
                placeholder="+251..."
              />
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Email</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className="w-full bg-[#1A1A1D] border border-white/10 text-white px-5 py-3.5 rounded-xl text-[14px] outline-none focus:border-[#E9ED2B] transition-colors"
              />
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Password (Optional)</label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                className="w-full bg-[#1A1A1D] border border-white/10 text-white px-5 py-3.5 rounded-xl text-[14px] outline-none focus:border-[#E9ED2B] transition-colors"
                placeholder="Leave blank to auto-generate"
              />
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={actionLoading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#E9ED2B] py-4 text-[13px] font-extrabold uppercase tracking-[1.5px] text-black hover:shadow-[0_0_20px_rgba(233,237,43,0.3)] transition-all disabled:opacity-50"
              >
                {actionLoading ? 'Provisioning...' : 'Provision Account'}
              </button>
            </div>
          </form>
        </div>
      </section>

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.2); }
      `}} />
    </div>
  );
}
