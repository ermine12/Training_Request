'use client';

import Image from 'next/image';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import PublicNav from '@/components/public/PublicNav';
import { handleFetch } from '@/lib/api';

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Password change state
  const [passwordData, setPasswordData] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [passwordStatus, setPasswordStatus] = useState({ loading: false, error: null, success: false });
  
  // Profile picture state
  const [uploadingPic, setUploadingPic] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    handleFetch('/me')
      .then(data => {
        setUser(data);
        setLoading(false);
      })
      .catch(() => {
        router.push('/login');
      });
  }, [router]);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwordData.new_password !== passwordData.confirm_password) {
      setPasswordStatus({ loading: false, error: "New passwords don't match.", success: false });
      return;
    }

    setPasswordStatus({ loading: true, error: null, success: false });
    try {
      await handleFetch('/password', {
        method: 'PUT',
        body: JSON.stringify({
          current_password: passwordData.current_password,
          new_password: passwordData.new_password
        })
      });
      setPasswordStatus({ loading: false, error: null, success: true });
      setPasswordData({ current_password: '', new_password: '', confirm_password: '' });
      setTimeout(() => setPasswordStatus(prev => ({ ...prev, success: false })), 3000);
    } catch (err) {
      setPasswordStatus({ loading: false, error: err.message || 'Failed to change password.', success: false });
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingPic(true);
    const formData = new FormData();
    formData.append('profile_picture', file);

    try {
      const res = await handleFetch('/profile/picture', {
        method: 'POST',
        body: formData
      });
      if (res.profile_picture) {
        setUser(prev => ({ ...prev, profile_picture: res.profile_picture }));
      }
    } catch (err) {
      alert('Failed to upload picture. ' + (err.message || ''));
    } finally {
      setUploadingPic(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const inputClass = "w-full bg-white border border-gray-200 text-gray-900 px-5 py-4 text-sm outline-none focus:border-[#C9822B] transition-colors placeholder-gray-400 font-sans";
  const labelClass = "block text-[11px] font-bold text-gray-500 uppercase tracking-[2px] mb-2 font-sans";

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F5F0] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-gray-200 border-t-[#C9822B] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="font-sans text-gray-900 bg-[#F8F5F0] min-h-screen pb-20">
      <div className="page-nav-wrapper">
        <PublicNav />
      </div>

      {/* Page header */}
      <div className="pt-8">
        <div className="max-w-5xl mx-auto px-6 mb-10">
          <p className="text-[10px] font-bold text-[#C9822B] uppercase tracking-[3px] mb-3">Dashboard</p>
          <h1 className="font-serif text-4xl md:text-5xl text-[#0A1930] font-bold leading-tight">
            My Profile
          </h1>
        </div>

        <div className="max-w-5xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* Left Column: Avatar Card */}
            <div className="md:col-span-1">
              <div className="bg-white border border-gray-100 shadow-sm rounded-none p-8 flex flex-col items-center text-center">
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept="image/*" 
                  onChange={handleFileChange}
                />
                
                {/* Clickable Avatar Container */}
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="relative group mb-6 cursor-pointer outline-none"
                  title="Click to change profile picture"
                >
                  <div className="w-32 h-32 rounded-full bg-gray-50 border border-gray-200 overflow-hidden flex items-center justify-center text-4xl font-bold text-[#C9822B] transition-transform duration-300 group-hover:scale-105">
                    {user.profile_picture ? (
                      <Image unoptimized width={96} height={96} src={user.profile_picture} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      <>{user.first_name ? user.first_name.charAt(0).toUpperCase() : 'U'}</>
                    )}
                  </div>
                  
                  {/* Luxury Overlay on Hover */}
                  <div className="absolute inset-0 bg-black/45 rounded-full flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <svg className="w-6 h-6 text-white mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span className="text-[10px] text-white font-bold uppercase tracking-wider font-sans">Change</span>
                  </div>

                  {uploadingPic && (
                    <div className="absolute inset-0 bg-white/80 rounded-full flex items-center justify-center">
                      <div className="w-8 h-8 border-4 border-gray-200 border-t-[#C9822B] rounded-full animate-spin" />
                    </div>
                  )}
                </div>
                
                <h2 className="font-serif text-2xl font-bold text-[#0A1930] mb-1">{user.first_name} {user.last_name}</h2>
                <p className="text-sm font-sans text-gray-500 mb-6 capitalize tracking-wide">{user.role || 'Client'}</p>

                <button 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingPic}
                  className="w-full py-4 px-4 bg-transparent border border-gray-300 hover:border-[#C9822B] hover:text-[#C9822B] text-gray-700 text-xs font-bold uppercase tracking-[2px] transition-colors disabled:opacity-50"
                >
                  Change Picture
                </button>
              </div>
            </div>

            {/* Right Column: Details & Password */}
            <div className="md:col-span-2 space-y-8">
              
              {/* Personal Information */}
              <div className="bg-white border border-gray-100 shadow-sm rounded-none p-8">
                <h3 className="font-serif text-2xl font-bold text-[#0A1930] mb-6 pb-4 border-b border-gray-100">Personal Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <label className={labelClass}>First Name</label>
                    <div className="text-[15px] font-sans text-gray-800 px-5 py-4 bg-gray-50/50 border border-gray-100">{user.first_name || '-'}</div>
                  </div>
                  <div>
                    <label className={labelClass}>Last Name</label>
                    <div className="text-[15px] font-sans text-gray-800 px-5 py-4 bg-gray-50/50 border border-gray-100">{user.last_name || '-'}</div>
                  </div>
                  <div>
                    <label className={labelClass}>Email Address</label>
                    <div className="text-[15px] font-sans text-gray-800 px-5 py-4 bg-gray-50/50 border border-gray-100">{user.email || '-'}</div>
                  </div>
                  <div>
                    <label className={labelClass}>Organization</label>
                    <div className="text-[15px] font-sans text-gray-800 px-5 py-4 bg-gray-50/50 border border-gray-100">{user.organization_name || '-'}</div>
                  </div>
                  <div>
                    <label className={labelClass}>Phone Number</label>
                    <div className="text-[15px] font-sans text-gray-800 px-5 py-4 bg-gray-50/50 border border-gray-100">{user.phone_number || '-'}</div>
                  </div>
                </div>
              </div>

              {/* Change Password */}
              <div className="bg-white border border-gray-100 shadow-sm rounded-none p-8">
                <h3 className="font-serif text-2xl font-bold text-[#0A1930] mb-6 pb-4 border-b border-gray-100">Change Password</h3>
                
                {passwordStatus.error && (
                  <div className="mb-6 p-4 border border-red-200 bg-red-50 text-red-600 text-[13px] font-sans">
                    {passwordStatus.error}
                  </div>
                )}
                {passwordStatus.success && (
                  <div className="mb-6 p-4 border border-green-200 bg-green-50 text-green-700 text-[13px] font-sans">
                    Password successfully updated!
                  </div>
                )}

                <form onSubmit={handlePasswordChange} className="space-y-6">
                  <div>
                    <label className={labelClass}>Current Password</label>
                    <input 
                      type="password" 
                      required 
                      className={inputClass}
                      value={passwordData.current_password}
                      onChange={(e) => setPasswordData({...passwordData, current_password: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>New Password</label>
                    <input 
                      type="password" 
                      required 
                      minLength={6}
                      className={inputClass}
                      value={passwordData.new_password}
                      onChange={(e) => setPasswordData({...passwordData, new_password: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Confirm New Password</label>
                    <input 
                      type="password" 
                      required 
                      minLength={6}
                      className={inputClass}
                      value={passwordData.confirm_password}
                      onChange={(e) => setPasswordData({...passwordData, confirm_password: e.target.value})}
                    />
                  </div>
                  <div className="pt-4">
                    <button 
                      type="submit" 
                      disabled={passwordStatus.loading}
                      className="py-4 px-10 bg-[#C9822B] hover:bg-[#B07020] text-white text-xs font-bold uppercase tracking-[2px] transition-colors disabled:opacity-50"
                    >
                      {passwordStatus.loading ? 'Updating...' : 'Update Password'}
                    </button>
                  </div>
                </form>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
