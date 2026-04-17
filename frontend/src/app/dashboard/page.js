'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { handleFetch } from '@/lib/api';

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Admin form state
  const [adminForm, setAdminForm] = useState({
    first_name: '',
    last_name: '',
    phone_number: '',
    email: '',
    role: ''
  });
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [adminSuccess, setAdminSuccess] = useState('');

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const data = await handleFetch('/me');
        setUser(data);
        if (data.role === 'admin') setAdminForm(f => ({...f, role: 'director'}));
        if (data.role === 'director') setAdminForm(f => ({...f, role: 'program_manager'}));
        if (data.role === 'program_manager') setAdminForm(f => ({...f, role: 'staff'}));
      } catch (err) {
        localStorage.removeItem('token');
        router.push('/login');
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    router.push('/login');
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    setAdminError('');
    setAdminSuccess('');
    setAdminLoading(true);

    try {
      const data = await handleFetch('/admin/users', {
        method: 'POST',
        body: JSON.stringify(adminForm),
      });

      let successMsg = `Successfully created user: ${data.user.email} (${data.user.role}).`;
      if (data.generated_password) {
        successMsg += ` Temporary Password: ${data.generated_password}`;
      }
      setAdminSuccess(successMsg);
      setAdminForm({
        ...adminForm,
        first_name: '',
        last_name: '',
        phone_number: '',
        email: ''
      });
    } catch (err) {
      setAdminError(err.message);
    } finally {
      setAdminLoading(false);
    }
  };

  const getAvailableRoles = () => {
    if (!user) return [];
    if (user.role === 'admin') return ['director', 'program_manager', 'staff'];
    if (user.role === 'director') return ['program_manager', 'staff'];
    if (user.role === 'program_manager') return ['staff'];
    return [];
  };

  if (loading || !user) {
    return <div className="flex items-center justify-center min-vh-100 p-20"><div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div></div>;
  }

  const availableRoles = getAvailableRoles();
  const canCreateUsers = availableRoles.length > 0;

  return (
    <div className="w-full max-w-4xl p-6 relative z-10 space-y-6">
      
      {/* Header Profile Card */}
      <div className="glass rounded-2xl p-6 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="text-center md:text-left">
          <h1 className="text-2xl font-bold text-white">Welcome, {user?.first_name}!</h1>
          <p className="text-indigo-300 font-mono text-sm mt-1">{user?.email} &mdash; <span className="uppercase inline-block bg-indigo-500/20 px-2 py-0.5 rounded text-indigo-300 font-semibold">{user?.role?.replace('_', ' ')}</span></p>
        </div>
        <button 
          onClick={handleLogout}
          className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/50 rounded-lg transition-colors font-medium text-sm w-full md:w-auto"
        >
          Logout
        </button>
      </div>

      {/* Admin User Creation Module */}
      {canCreateUsers && (
        <div className="glass rounded-2xl p-8">
          <h2 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-400 mb-6">
            Create Internal User
          </h2>

          {adminError && <div className="mb-6 p-3 rounded bg-red-500/10 border border-red-500/50 text-red-400 text-sm">{adminError}</div>}
          {adminSuccess && <div className="mb-6 p-4 rounded bg-emerald-500/10 border border-emerald-500/50 text-emerald-400 text-sm font-mono break-words">{adminSuccess}</div>}

          <form onSubmit={handleAdminSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">First Name</label>
              <input type="text" required value={adminForm.first_name} onChange={(e) => setAdminForm({...adminForm, first_name: e.target.value})} className="glass-input" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Last Name</label>
              <input type="text" required value={adminForm.last_name} onChange={(e) => setAdminForm({...adminForm, last_name: e.target.value})} className="glass-input" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Phone Number</label>
              <input type="tel" required value={adminForm.phone_number} onChange={(e) => setAdminForm({...adminForm, phone_number: e.target.value})} className="glass-input" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Email</label>
              <input type="email" required value={adminForm.email} onChange={(e) => setAdminForm({...adminForm, email: e.target.value})} className="glass-input" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-300 mb-1">Assign Role</label>
              <select 
                required 
                value={adminForm.role}
                onChange={(e) => setAdminForm({...adminForm, role: e.target.value})}
                className="glass-input appearance-none cursor-pointer"
              >
                {availableRoles.map(r => (
                  <option key={r} value={r} className="bg-zinc-900 text-white">{r.replace('_', ' ').toUpperCase()}</option>
                ))}
              </select>
            </div>
            
            <div className="md:col-span-2 mt-2">
              <button disabled={adminLoading} type="submit" className="glass-button flex items-center justify-center gap-2">
                {adminLoading && <div className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin"></div>}
                Create User
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Placeholder for future sections */}
      <div className="glass rounded-2xl p-8 border-dashed border-white/20 opacity-50 text-center">
        <p className="text-slate-400">Training Requests Module (Coming Soon)</p>
      </div>

    </div>
  );
}
