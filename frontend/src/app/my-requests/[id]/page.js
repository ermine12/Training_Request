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
  const [meetingScheduled, setMeetingScheduled] = useState(false);
  const [meetingInfo, setMeetingInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const formatLocalDate = (dateString) => {
    if (!dateString) return '';
    const match = typeof dateString === 'string' ? dateString.match(/^(\d{4})-(\d{2})-(\d{2})/) : null;
    if (match) {
      const year = parseInt(match[1], 10);
      const month = parseInt(match[2], 10) - 1;
      const day = parseInt(match[3], 10);
      return new Date(year, month, day).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    }
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'N/A';
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatLocalDateShort = (dateString) => {
    if (!dateString) return '';
    const match = typeof dateString === 'string' ? dateString.match(/^(\d{4})-(\d{2})-(\d{2})/) : null;
    if (match) {
      const year = parseInt(match[1], 10);
      const month = parseInt(match[2], 10) - 1;
      const day = parseInt(match[3], 10);
      return new Date(year, month, day).toLocaleDateString();
    }
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'N/A';
    return date.toLocaleDateString();
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push(`/login?next=/my-requests/${id}`);
      return;
    }

    // Decode userId and role from JWT token directly — no extra network call needed
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (payload.role && payload.role !== 'client') {
        router.push('/dashboard');
        return;
      }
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

        try {
          const mStatus = await handleFetch(`/notifications/meeting-status/${id}`);
          setMeetingScheduled(mStatus.scheduled);
          setMeetingInfo(mStatus.meeting);
        } catch (e) { console.error("Failed to fetch meeting status", e); }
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
  }  const Step = ({ number, title, desc, isActive, isPast, isDeclined }) => {
    let circleClass = "relative z-10 flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all duration-500 font-bold text-sm shrink-0 ";
    let textTitleClass = "font-bold text-[15px] transition-colors duration-500 mb-1 ";
    let textDescClass = "text-[13px] leading-relaxed transition-colors duration-500 max-w-[260px] ";

    if (isDeclined) {
      circleClass += "border-red-500 text-red-500 bg-[#FDFCFB]";
      textTitleClass += "text-red-600";
      textDescClass += "text-red-500/80";
    } else if (isActive) {
      circleClass += "border-[#C9822B] text-[#C9822B] bg-[#FDFCFB] ring-4 ring-[#C9822B]/20 shadow-[0_4px_12px_rgba(201,130,43,0.25)]";
      textTitleClass += "text-[#C9822B]";
      textDescClass += "text-gray-700";
    } else if (isPast) {
      circleClass += "border-[#C9822B] bg-[#C9822B] text-white";
      textTitleClass += "text-gray-900";
      textDescClass += "text-gray-500";
    } else {
      circleClass += "border-gray-200 text-gray-400 bg-[#FDFCFB]";
      textTitleClass += "text-gray-400";
      textDescClass += "text-gray-400";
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
    <div className="font-sans text-gray-900 bg-[#F8F5F0] min-h-screen pb-20">
      <div className="page-nav-wrapper">
        <PublicNav />
      </div>

      {/* Page header */}
      <div className="pt-8">
        <div className="max-w-4xl mx-auto px-6 mb-10">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-[10px] text-gray-500 uppercase tracking-[3px] font-bold mb-8">
            <Link href="/my-requests" className="hover:text-[#C9822B] transition-colors">My Requests</Link>
            <span>→</span>
            <span className="text-[#C9822B]">#{id}</span>
          </div>
          
          {loading ? (
            <div className="w-48 h-10 bg-gray-200 animate-pulse rounded" />
          ) : request ? (
            <>
              <p className="text-[10px] font-bold text-[#C9822B] uppercase tracking-[3px] mb-3">
                Request #{request.req_id} • {new Date(request.created_at).toLocaleDateString()}
              </p>
              <h1 className="font-serif text-3xl md:text-5xl text-[#0A1930] font-bold leading-tight">
                {request.training_field}
              </h1>
            </>
          ) : (
            <h1 className="font-serif text-3xl text-[#0A1930] font-bold">Request Not Found</h1>
          )}
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6">
        {error && (
          <div className="mb-8 border border-red-200 bg-red-50 px-6 py-4">
            <p className="text-red-600 text-[13px] font-medium font-sans">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="w-10 h-10 border-4 border-gray-200 border-t-[#C9822B] rounded-full animate-spin" />
          </div>
        ) : request && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            
            {/* Left Col: Timeline — light luxury panel */}
            <div className="md:col-span-1">
              <div className="bg-[#FDFCFB] border border-[#EBE6DD] p-8 sticky top-8 shadow-sm">
                <h2 className="font-serif text-xl font-semibold mb-8 border-b border-[#EBE6DD] pb-4 text-[#0A1930]">Application Status</h2>
                
                <div className="relative">
                  {/* Connecting Line */}
                  <div className="absolute left-5 top-5 bottom-12 w-[2px] bg-gray-200 -ml-[1px]" />
                  {/* Active Line Fill */}
                  {currentIndex > 0 && currentIndex !== -1 && (
                    <div 
                      className="absolute left-5 top-5 w-[2px] bg-[#C9822B] -ml-[1px] transition-all duration-1000"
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
                    title="Staff Assigned" 
                    desc="Staff is assigned for negotiation and resource allocation."
                    isActive={currentIndex === 2}
                    isPast={currentIndex > 2}
                  />

                  {/* Dynamic Milestones shown when in negotiation or later */}
                  {currentIndex >= 3 && milestones.length > 0 && (
                    <div className="ml-10 border-l-[2px] border-dashed border-gray-200 pl-8 pb-8 pt-4 space-y-6 mt-4 relative">
                       {milestones.map((m) => (
                          <div key={m.milestone_id} className="relative">
                             <div className={`absolute -left-[41px] top-1 w-4 h-4 rounded-full border-2 ${m.status === 'agreed' ? 'bg-[#C9822B] border-[#C9822B]' : 'bg-[#FDFCFB] border-gray-300'}`} />
                             <p className={`text-sm font-bold ${m.status === 'agreed' ? 'text-gray-900' : 'text-gray-400'}`}>{m.title}</p>
                             <p className="text-xs text-[#C9822B] uppercase tracking-widest mt-1 opacity-80">{m.status === 'agreed' ? 'Agreed' : 'Pending Review'}</p>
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
                    title="Proposed Agreement" 
                    desc="Agreement proposed and pending response."
                    isActive={currentIndex === 4}
                    isPast={currentIndex > 4}
                  />
                  <Step 
                    number="5" 
                    title="Scheduled" 
                    desc="Everything finalized. See you at the institute!"
                    isActive={currentIndex === 5}
                    isPast={currentIndex > 5}
                  />
                </div>
              </div>
            </div>

            {/* Right Col: Details */}
            <div className="md:col-span-2 space-y-8">
              
              {currentIndex === -1 && (
                <div className="bg-red-50 border border-red-200 p-8 shadow-sm">
                  <h3 className="font-bold text-red-600 mb-2 font-sans">Application Declined</h3>
                  <p className="text-red-500 text-[14px] font-sans">Unfortunately, we cannot accommodate this request at this time. An administrator will contact you with more details.</p>
                  {request.rejection_reason && (
                    <div className="mt-4 bg-white/50 border border-red-100 p-4 rounded">
                      <p className="text-[10px] font-bold text-red-800 uppercase tracking-widest mb-1 font-sans">Reason for Rejection</p>
                      <p className="text-red-700 text-[14px] font-sans">{request.rejection_reason}</p>
                    </div>
                  )}
                </div>
              )}

              {currentIndex === 4 && (
                <div className="bg-white border border-gray-100 shadow-sm p-8">
                  <h2 className="font-serif text-2xl font-bold mb-6 border-b border-gray-100 pb-4 text-[#0A1930]">Agreement Status</h2>
                  
                  {agreement?.client_confirmed ? (
                    <div className="bg-orange-50 border border-orange-100 p-6 flex items-start gap-4">
                      <div className="w-8 h-8 rounded-full bg-[#C9822B] flex items-center justify-center shrink-0 mt-1">
                        <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900 text-lg mb-1 font-sans">You have signed the agreement</h3>
                        <p className="text-gray-600 text-[14px] leading-relaxed font-sans">We are now waiting for the assigned staff to countersign. Once both parties have signed, it will be forwarded for Final Clearance.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-green-50 border border-green-200 p-6 flex items-start gap-4">
                      <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                        <svg className="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="font-bold text-green-800 text-lg mb-2 font-sans">Proposed Agreement</h3>
                        <p className="text-green-700 text-[14px] mb-5 leading-relaxed font-sans">Did you agree to the proposed terms? Please confirm to proceed to the final step.</p>
                        <button 
                          onClick={async (e) => {
                            e.target.disabled = true;
                            e.target.innerText = 'Confirming...';
                            try {
                              await handleFetch(`/agreements/${id}/sign`, { method: 'POST' });
                              const agrData = await handleFetch(`/agreements/${id}`);
                              if (agrData.agreement) setAgreement(agrData.agreement);
                            } catch (err) {
                              alert(`Error: ${err.message}`);
                              e.target.disabled = false;
                              e.target.innerText = 'Confirm Agreement';
                            }
                          }}
                          className="bg-green-600 text-white px-8 py-3 text-xs font-bold uppercase tracking-wider hover:bg-green-500 transition-colors shadow-sm disabled:opacity-50 font-sans"
                        >
                          Confirm Agreement
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {currentIndex === 5 && (
                <div className="bg-[#C9822B] border border-[#C9822B] p-8 flex items-start gap-4 shadow-sm">
                  <div className="text-3xl shrink-0">🎉</div>
                  <div>
                    <h3 className="font-bold text-white text-xl mb-2 font-sans">Training Program Confirmed!</h3>
                    <p className="text-white/90 text-[14px] mb-1 font-sans">Your training request has received <span className="text-white font-bold">final clearance</span> and is now scheduled.</p>
                    <p className="text-white/90 text-[14px] font-sans">The institute will contact you shortly to confirm the exact schedule and location. Thank you for choosing our training programs.</p>
                    {request.proposed_training_date && (
                      <div className="mt-4 bg-white/10 border border-white/20 px-5 py-3 inline-block">
                        <p className="text-[10px] font-bold text-white/70 uppercase tracking-[2px] mb-1 font-sans">Scheduled Date</p>
                        <p className="text-white font-bold text-lg font-sans">{formatLocalDate(request.proposed_training_date)}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Chat Hub */}
              {request?.staff_id && currentUserId && currentIndex !== -1 && currentIndex < 5 && (
                <div className="bg-white border border-gray-100 shadow-sm p-8 mt-6">
                  <h2 className="font-serif text-2xl font-bold mb-6 border-b border-gray-100 pb-4 text-[#0A1930]">Negotiation Channel</h2>
                  
                  {meetingScheduled && meetingInfo && (
                    <div className="mb-6 bg-amber-50 border border-amber-200 p-5 rounded flex items-start gap-3">
                      <span className="text-xl shrink-0">📅</span>
                      <div>
                        <div className="font-bold text-gray-900 text-[14px] mb-1">Meeting Scheduled</div>
                        <div className="text-gray-700 text-xs leading-relaxed">{meetingInfo.message}</div>
                      </div>
                    </div>
                  )}

                  <p className="text-[14px] text-gray-500 mb-6 font-sans">Communicate directly with your assigned staff member to finalize details.</p>
                  <div className="h-[500px] border border-gray-200 overflow-hidden">
                    <ChatHub requestId={id} currentUserId={currentUserId} />
                  </div>
                </div>
              )}

              <div className="bg-white border border-gray-100 shadow-sm p-8">
                <h2 className="font-serif text-2xl font-bold mb-6 border-b border-gray-100 pb-4 text-[#0A1930]">Request Details</h2>
                
                <div className="grid grid-cols-2 gap-y-8 gap-x-8">
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-2 font-sans">Organization</p>
                    <p className="text-[15px] font-medium text-gray-800 font-sans">{request.organization_name}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-2 font-sans">Director/CEO</p>
                    <p className="text-[15px] font-medium text-gray-800 font-sans">{request.ceo_name}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-2 font-sans">Duration</p>
                    <p className="text-[15px] font-medium text-gray-800 font-sans">{request.training_duration}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-2 font-sans">Trainees</p>
                    <p className="text-[15px] font-medium text-gray-800 font-sans">{request.trainee_count} personnel</p>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-2 font-sans">Proposed Start Date</p>
                    <p className="text-[15px] font-medium text-gray-800 font-sans">{request.proposed_training_date ? formatLocalDateShort(request.proposed_training_date) : 'Not specified'}</p>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-2 font-sans">Proposed End Date</p>
                    <p className="text-[15px] font-medium text-gray-800 font-sans">
                      {request.proposed_end_date ? formatLocalDateShort(request.proposed_end_date) : 'Not specified'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-gray-100 shadow-sm p-8">
                <h2 className="font-serif text-2xl font-bold mb-6 border-b border-gray-100 pb-4 text-[#0A1930]">Objectives & Notes</h2>
                
                <div className="space-y-8">
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-2 font-sans">Reason for Training</p>
                    <p className="text-gray-600 text-[14px] leading-relaxed font-sans">{request.training_goal}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-2 font-sans">Expected Information / Skills</p>
                    <p className="text-gray-600 text-[14px] leading-relaxed font-sans">{request.expected_information}</p>
                  </div>
                  {request.attachment_path && (
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-2 font-sans">Attached Proposal</p>
                      <a 
                        href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api'}/requests/${request.req_id}/download?token=${typeof window !== 'undefined' ? localStorage.getItem('token') : ''}`} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="inline-flex items-center gap-2 text-[14px] text-[#C9822B] hover:text-[#B07020] font-medium font-sans"
                      >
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
