'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import PublicNav from '@/components/public/PublicNav';
import ChatHub from '@/components/dashboard/ChatHub';
import { handleFetch } from '@/lib/api';

export default function RequestDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id;

  const [request, setRequest] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [milestones, setMilestones] = useState([]);
  const [agreement, setAgreement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push(`/login?next=/my-requests/${id}`);
      return;
    }

    // Decode userId from JWT token directly — no extra network call needed
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      setCurrentUserId(payload.user_id || payload.id || payload.sub);
    } catch (e) {
      console.warn('Could not decode token', e);
    }

    const fetchRequest = async () => {
      try {
        const data = await handleFetch('/requests');
        const found = data.requests?.find(r => r.req_id === id);
        
        if (!found) throw new Error("Request not found or access denied.");
        setRequest(found);

        try {
          const mData = await handleFetch(`/negotiation/${id}/milestones`);
          if (mData.milestones) setMilestones(mData.milestones);
        } catch (e) { console.error("Failed to fetch milestones", e); }

        try {
          const agrData = await handleFetch(`/agreements/${id}`);
          if (agrData.agreement) setAgreement(agrData.agreement);
        } catch (e) { console.error("Failed to fetch agreement", e); }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchRequest();
  }, [id, router]);

  // Determine stage progress — derived from rejection_reason and request_approvals
  // (the DB has no `status` column on training_requests)
  const getStageIndex = (req) => {
    if (!req) return 0;

    const currentApproval = req.request_approvals?.[0];

    // Declined: explicit rejection reason OR the latest approval step was rejected
    if (req.rejection_reason) return -1;
    if (currentApproval?.status === 'rejected') return -1;

    // Fully approved: PM final approval step is marked approved
    if (currentApproval?.step === 'program_manager_final_approval' && currentApproval?.status === 'approved') return 5;

    if (!currentApproval) return 1;

    switch (currentApproval.step) {
      case 'director_approval':
      case 'program_manager_initial_review':
        return 1;
      case 'staff_assignment':
        return 2;
      case 'staff_client_agreement':
        if (currentApproval.status === 'pending') return 3;
        return 4;
      case 'program_manager_final_approval':
        return 4;
      default:
        return 1;
    }
  };

  let currentIndex = getStageIndex(request);
  if (agreement && agreement.status === 'pending_signature') {
    currentIndex = 4;
  }

  const Step = ({ number, title, desc, isActive, isPast, isDeclined }) => {
    let circleClass = "w-10 h-10 rounded-full flex items-center justify-center border-2 shrink-0 font-bold transition-all z-10 relative ";
    let textTitleClass = "font-bold mb-1 ";
    let textDescClass = "text-sm ";

    if (isDeclined) {
      circleClass += "border-red-500 text-red-500 bg-ink";
      textTitleClass += "text-red-600";
      textDescClass += "text-red-500";
    } else if (isActive) {
      circleClass += "border-gold text-gold ring-4 ring-gold/20 bg-ink";
      textTitleClass += "text-cream";
      textDescClass += "text-muted";
    } else if (isPast) {
      circleClass += "border-gold bg-gold text-ink";
      textTitleClass += "text-cream";
      textDescClass += "text-muted";
    } else {
      circleClass += "border-border text-dim bg-ink2";
      textTitleClass += "text-dim";
      textDescClass += "text-dim";
    }

    return (
      <div className="flex gap-6 relative">
        <div className={circleClass}>
          {isPast && !isDeclined ? (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          ) : number}
        </div>
        <div className="pt-2 pb-12">
          <p className={textTitleClass}>{title}</p>
          <p className={textDescClass}>{desc}</p>
        </div>
      </div>
    );
  };

  return (
    <div className="font-sans text-cream bg-ink min-h-screen pb-20 transition-colors duration-300">
      <PublicNav />

      {/* Page header */}
      <div className="pt-20">
        <div className="bg-ink2 border-b border-border px-6 py-10 transition-colors duration-300">
          <div className="max-w-4xl mx-auto">
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-xs text-dim uppercase tracking-[2px] font-bold mb-6">
              <Link href="/my-requests" className="hover:text-gold transition-colors">My Requests</Link>
              <span>→</span>
              <span className="text-gold">#{id}</span>
            </div>
            
            {loading ? (
              <div className="w-48 h-10 bg-border animate-pulse rounded" />
            ) : request ? (
              <>
                <p className="text-[10px] font-bold text-gold uppercase tracking-[3px] mb-2">
                  Request #{request.req_id} • {new Date(request.created_at).toLocaleDateString()}
                </p>
                <h1 className="font-serif text-3xl md:text-4xl text-cream font-semibold leading-tight">
                  {request.training_field}
                </h1>
              </>
            ) : (
              <h1 className="font-serif text-3xl text-cream font-semibold">Request Not Found</h1>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-12">
        {error && (
          <div className="mb-8 border border-red-200 bg-red-50 px-6 py-4">
            <p className="text-red-600 text-sm font-medium">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="w-8 h-8 border-2 border-border border-t-gold rounded-full animate-spin" />
          </div>
        ) : request && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            
            {/* Left Col: Timeline */}
            <div className="md:col-span-1">
              <div className="bg-ink2 border border-border p-8 sticky top-28 transition-colors duration-300">
                <h2 className="font-serif text-xl font-semibold mb-8 border-b border-border pb-4">Application Status</h2>
                
                <div className="relative">
                  {/* Connecting Line */}
                  <div className="absolute left-5 top-5 bottom-12 w-[2px] bg-border -ml-[1px]" />
                  {/* Active Line Fill */}
                  {currentIndex > 0 && currentIndex !== -1 && (
                    <div 
                      className="absolute left-5 top-5 w-[2px] bg-gold -ml-[1px] transition-all duration-1000"
                      style={{ height: `${(currentIndex - 1) * 25}%` }} 
                    />
                  )}

                  <Step 
                    number="1" 
                    title="Submitted" 
                    desc="Application received and pending initial review."
                    isActive={currentIndex === 1}
                    isPast={currentIndex > 1}
                    isDeclined={currentIndex === -1}
                  />
                  <Step 
                    number="2" 
                    title="Assigned" 
                    desc="Assigned to a Program Manager for resource allocation."
                    isActive={currentIndex === 2}
                    isPast={currentIndex > 2}
                  />

                  {/* Dynamic Milestones shown when in negotiation or later */}
                  {currentIndex >= 3 && milestones.length > 0 && (
                    <div className="ml-10 border-l-[2px] border-dashed border-border pl-8 pb-8 pt-4 space-y-6 mt-4 relative">
                       {milestones.map((m) => (
                         <div key={m.milestone_id} className="relative">
                            <div className={`absolute -left-[41px] top-1 w-4 h-4 rounded-full border-2 ${m.status === 'agreed' ? 'bg-gold border-gold' : 'bg-ink border-dim'}`} />
                            <p className={`text-sm font-bold ${m.status === 'agreed' ? 'text-cream' : 'text-dim'}`}>{m.title}</p>
                            <p className="text-xs text-dim uppercase tracking-widest mt-1">{m.status === 'agreed' ? 'Agreed' : 'Pending Review'}</p>
                         </div>
                       ))}
                    </div>
                  )}

                  {currentIndex < 3 && (
                    <Step 
                      number="3" 
                      title="Negotiation" 
                      desc="Coordinating curriculum, dates, and final costs."
                      isActive={currentIndex === 3}
                      isPast={currentIndex > 3}
                    />
                  )}

                  <Step 
                    number="4" 
                    title="Agreement Ready" 
                    desc="Final agreement generated and pending signature."
                    isActive={currentIndex === 4}
                    isPast={currentIndex > 4}
                  />
                  <Step 
                    number="5" 
                    title="Training Scheduled" 
                    desc="Everything finalized. See you at the institute!"
                    isActive={currentIndex === 5}
                    isPast={currentIndex > 5}
                  />
                </div>
              </div>
            </div>

            {/* Right Col: Details */}
            <div className="md:col-span-2 space-y-6">
              
              {currentIndex === -1 && (
                <div className="bg-red-900/10 border border-red-500/20 p-8">
                  <h3 className="font-bold text-red-500 mb-2">Application Declined</h3>
                  <p className="text-red-400 text-sm">Unfortunately, we cannot accommodate this request at this time. An administrator will contact you with more details.</p>
                </div>
              )}

              {currentIndex === 4 && (
                <div className="bg-green-900/10 border border-green-500/20 p-8 flex items-start gap-4">
                  <svg className="w-6 h-6 text-green-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <div>
                    <h3 className="font-bold text-green-500 mb-2">Training Agreement is Ready</h3>
                    <p className="text-green-400 text-sm mb-4">Your final training agreement has been drafted and is ready for signature.</p>
                    <button 
                      onClick={async () => {
                        try {
                          await handleFetch(`/agreements/${id}/sign`, { method: 'POST' });
                          alert('Agreement signed successfully!');
                          window.location.reload();
                        } catch (err) {
                          alert(`Error: ${err.message}`);
                        }
                      }}
                      className="bg-green-600 text-white px-6 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-green-700 transition-colors"
                    >
                      Review & Sign Document
                    </button>
                  </div>
                </div>
              )}

              {currentIndex === 5 && (
                <div className="bg-gold border border-gold2 p-8 flex items-start gap-4 rounded-2xl">
                  <div className="text-3xl shrink-0">🎉</div>
                  <div>
                    <h3 className="font-bold text-ink text-xl mb-2">Training Program Confirmed!</h3>
                    <p className="text-ink/80 text-sm mb-1">Your training request has received <span className="text-ink font-bold">final clearance</span> from the Program Manager.</p>
                    <p className="text-ink/80 text-sm">The institute will contact you shortly to confirm the exact schedule and location. Thank you for choosing our training programs.</p>
                    {request.proposed_training_date && (
                      <div className="mt-4 bg-ink/10 border border-ink/20 rounded-xl px-5 py-3 inline-block">
                        <p className="text-[10px] font-bold text-ink/70 uppercase tracking-[2px] mb-1">Scheduled Date</p>
                        <p className="text-ink font-bold text-lg">{new Date(request.proposed_training_date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Chat Hub - show whenever a staff member is assigned to this request */}
              {request?.staff_id && currentUserId && (
                <div className="bg-ink2 border border-border p-8 mt-6 transition-colors duration-300">
                  <h2 className="font-serif text-xl font-semibold mb-6 border-b border-border pb-4">Negotiation Channel</h2>
                  <p className="text-sm text-muted mb-6">Communicate directly with your assigned staff member to finalize details.</p>
                  <div className="h-[500px] border border-border rounded-xl overflow-hidden">
                    <ChatHub requestId={id} currentUserId={currentUserId} />
                  </div>
                </div>
              )}

              <div className="bg-ink2 border border-border p-8 transition-colors duration-300">
                <h2 className="font-serif text-xl font-semibold mb-6 border-b border-border pb-4">Request Details</h2>
                
                <div className="grid grid-cols-2 gap-y-6 gap-x-8">
                  <div>
                    <p className="text-[10px] font-bold text-dim uppercase tracking-[2px] mb-1">Organization</p>
                    <p className="font-medium text-cream">{request.organization_name}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-dim uppercase tracking-[2px] mb-1">Director/CEO</p>
                    <p className="font-medium text-cream">{request.ceo_name}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-dim uppercase tracking-[2px] mb-1">Duration</p>
                    <p className="font-medium text-cream">{request.training_duration}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-dim uppercase tracking-[2px] mb-1">Trainees</p>
                    <p className="font-medium text-cream">{request.trainee_count} personnel</p>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-[10px] font-bold text-dim uppercase tracking-[2px] mb-1">Proposed Start Date</p>
                    <p className="font-medium text-cream">{request.proposed_training_date ? new Date(request.proposed_training_date).toLocaleDateString() : 'Not specified'}</p>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-[10px] font-bold text-dim uppercase tracking-[2px] mb-1">Proposed End Date</p>
                    <p className="font-medium text-cream">
                      {request.proposed_end_date ? new Date(request.proposed_end_date).toLocaleDateString() : 'Not specified'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-ink2 border border-border p-8 transition-colors duration-300">
                <h2 className="font-serif text-xl font-semibold mb-6 border-b border-border pb-4">Objectives & Notes</h2>
                
                <div className="space-y-6">
                  <div>
                    <p className="text-[10px] font-bold text-dim uppercase tracking-[2px] mb-2">Reason for Training</p>
                    <p className="text-muted text-sm leading-relaxed">{request.training_goal}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-dim uppercase tracking-[2px] mb-2">Expected Information / Skills</p>
                    <p className="text-muted text-sm leading-relaxed">{request.expected_information}</p>
                  </div>
                  {request.attachment_path && (
                    <div>
                      <p className="text-[10px] font-bold text-dim uppercase tracking-[2px] mb-2">Attached Proposal</p>
                      <a href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api'}/requests/${request.req_id}/download`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-gold hover:text-gold2 font-medium">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                        </svg>
                        View Document
                      </a>
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
}
