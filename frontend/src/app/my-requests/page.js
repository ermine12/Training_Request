'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import PublicNav from '@/components/public/PublicNav';
import { handleFetch } from '@/lib/api';

function MyRequestsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const successMsg = searchParams.get('success');

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Guard: redirect to login if not authenticated
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login?next=/my-requests');
      return;
    }
    
    const fetchRequests = async () => {
      try {
        const data = await handleFetch('/requests');
        setRequests(data.requests || []);
      } catch (err) {
        setError("Could not load your requests. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    fetchRequests();
  }, [router]);

  const getDerivedStatus = (req) => {
    if (req.rejection_reason) return 'declined';
    if (!req.request_approvals || req.request_approvals.length === 0) return 'pending';
    
    const currentStep = req.request_approvals[0];
    if (currentStep.status === 'rejected') return 'declined';
    
    switch (currentStep.step) {
      case 'director_approval':
      case 'program_manager_assignment':
        return 'pending';
      case 'staff_assignment':
      case 'staff_client_agreement':
        return 'negotiation';
      case 'program_manager_final_approval':
        return currentStep.status === 'approved' ? 'approved' : 'negotiation';
      default:
        return 'pending';
    }
  };

  const getStatusDisplay = (status) => {
    switch (status) {
      case 'pending': return <span className="bg-amber-100 text-amber-800 px-3 py-1 text-xs font-bold uppercase tracking-wider rounded">Under Review</span>;
      case 'assigned': return <span className="bg-blue-100 text-blue-800 px-3 py-1 text-xs font-bold uppercase tracking-wider rounded">Assigned to Staff</span>;
      case 'negotiation': return <span className="bg-purple-100 text-purple-800 px-3 py-1 text-xs font-bold uppercase tracking-wider rounded">In Negotiation</span>;
      case 'approved': return <span className="bg-green-100 text-green-800 px-3 py-1 text-xs font-bold uppercase tracking-wider rounded">Active / Approved</span>;
      case 'declined': return <span className="bg-red-100 text-red-800 px-3 py-1 text-xs font-bold uppercase tracking-wider rounded">Declined</span>;
      default: return <span className="bg-gray-100 text-gray-600 px-3 py-1 text-xs font-bold uppercase tracking-wider rounded">{status}</span>;
    }
  };

  return (
    <div className="font-sans text-cream bg-ink min-h-screen pb-20 transition-colors duration-300">
      <PublicNav />

      {/* Page header */}
      <div className="pt-20">
        <div className="bg-ink2 border-b border-border px-6 py-10 transition-colors duration-300">
          <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="text-[10px] font-bold text-gold uppercase tracking-[3px] mb-2">Client Dashboard</p>
              <h1 className="font-serif text-4xl text-cream font-semibold leading-tight">
                My Training Requests
              </h1>
            </div>
            <Link 
              href="/apply"
              className="border border-gold bg-gold text-ink px-6 py-3 text-xs font-bold tracking-[0.1em] uppercase hover:bg-gold2 hover:border-gold2 transition-colors duration-300 w-fit shrink-0"
            >
              + New Request
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-12">
        
        {/* Analytics Header */}
        {!loading && requests.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
            <div className="bg-ink2 border border-border p-6 flex flex-col justify-center items-center">
              <span className="text-3xl font-serif text-cream mb-1">{requests.length}</span>
              <span className="text-[10px] font-bold text-dim uppercase tracking-[2px]">Total Requests</span>
            </div>
            <div className="bg-ink2 border border-border border-t-4 border-t-amber-500 p-6 flex flex-col justify-center items-center">
              <span className="text-3xl font-serif text-cream mb-1">{requests.filter(r => getDerivedStatus(r) === 'pending' || getDerivedStatus(r) === 'negotiation' || getDerivedStatus(r) === 'assigned').length}</span>
              <span className="text-[10px] font-bold text-dim uppercase tracking-[2px]">In Progress</span>
            </div>
            <div className="bg-ink2 border border-border border-t-4 border-t-green-500 p-6 flex flex-col justify-center items-center">
              <span className="text-3xl font-serif text-cream mb-1">{requests.filter(r => getDerivedStatus(r) === 'approved').length}</span>
              <span className="text-[10px] font-bold text-dim uppercase tracking-[2px]">Approved</span>
            </div>
            <div className="bg-ink2 border border-border border-t-4 border-t-red-500 p-6 flex flex-col justify-center items-center">
              <span className="text-3xl font-serif text-cream mb-1">{requests.filter(r => getDerivedStatus(r) === 'declined').length}</span>
              <span className="text-[10px] font-bold text-dim uppercase tracking-[2px]">Declined</span>
            </div>
          </div>
        )}

        {successMsg && (
          <div className="mb-8 border border-green-200 bg-green-50 px-6 py-5 flex items-start gap-4">
            <svg className="w-5 h-5 text-green-600 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <div>
              <p className="text-green-800 font-bold mb-1">Request Submitted Successfully</p>
              <p className="text-green-700 text-sm">Your application has been received and is now under review. You can track its progress below.</p>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-8 border border-red-200 bg-red-50 px-6 py-4">
            <p className="text-red-600 text-sm font-medium">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="w-8 h-8 border-2 border-border border-t-gold rounded-full animate-spin" />
          </div>
        ) : requests.length === 0 ? (
          <div className="bg-ink2 border border-border p-12 text-center transition-colors duration-300">
            <h3 className="font-serif text-xl font-semibold mb-2 text-cream">No Requests Found</h3>
            <p className="text-muted text-sm mb-6 max-w-md mx-auto">
              You haven't submitted any training requests yet. Browse our catalog and submit your first application.
            </p>
            <Link 
              href="/"
              className="inline-block border border-gold text-gold px-6 py-3 text-xs font-bold tracking-[0.1em] uppercase hover:bg-gold hover:text-ink transition-colors duration-300"
            >
              Browse Programs
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map(req => (
              <Link key={req.req_id} href={`/my-requests/${req.req_id}`} className="block">
                <div className="bg-ink2 border border-border p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-gold/50 transition-all cursor-pointer group">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-xs text-gold font-bold uppercase tracking-[1px]">#{req.req_id}</span>
                      <span className="text-dim">•</span>
                      <span className="text-xs text-muted">{new Date(req.created_at).toLocaleDateString()}</span>
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-cream mb-1 group-hover:text-gold transition-colors">
                      {req.training_field}
                    </h3>
                    <p className="text-sm text-muted">
                      {req.organization_name} — {req.trainee_count} Trainees, {req.training_duration}
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-6 shrink-0 border-t md:border-t-0 md:border-l border-border pt-4 md:pt-0 md:pl-6">
                    <div className="text-right">
                      <p className="text-[10px] font-bold text-dim uppercase tracking-[1px] mb-2 text-left md:text-right">Status</p>
                      {getStatusDisplay(getDerivedStatus(req))}
                    </div>
                    <div className="hidden md:block text-dim group-hover:text-gold transition-colors">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}

export default function MyRequestsPage() {
  return (
    <Suspense fallback={
      <div className="font-sans text-cream bg-ink min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-border border-t-gold rounded-full animate-spin" />
      </div>
    }>
      <MyRequestsContent />
    </Suspense>
  );
}
