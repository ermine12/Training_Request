'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import PublicNav from '@/components/public/PublicNav';
import DiscussionHub from '@/components/dashboard/DiscussionHub';
import DownloadAttachment from '@/components/dashboard/DownloadAttachment';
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

    // PM has granted final clearance AND client already accepted → stage 5
    if (currentApproval?.step === 'program_manager_final_approval' && currentApproval?.status === 'approved') {
      // If client confirmed, show the completed stage
      if (req.agreement_documents?.client_confirmed) return 5;
      // If PM approved but client hasn't decided yet → keep at stage 4 so they see the accept/reject UI
      return 4;
    }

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
            {/* Left Col: Timeline has been removed per user request */}

            {/* Right Col: Details */}
            <div className="md:col-span-3 space-y-8">
              
              {currentIndex === -1 && (() => {
                // Determine WHO rejected: if agreement status is 'rejected', client rejected the proposal
                const clientRejected = agreement?.status === 'rejected';
                return clientRejected ? (
                  <div className="bg-red-50 border border-red-200 p-8 shadow-sm">
                    <h3 className="font-bold text-red-700 mb-2 font-sans text-lg">You Rejected the Final Proposal</h3>
                    <p className="text-red-600 text-[14px] font-sans mb-4">You rejected the final proposal submitted for this training request. The request has been closed.</p>
                    {request.rejection_reason && (
                      <div className="bg-white border border-red-100 p-4 rounded">
                        <p className="text-[10px] font-bold text-red-800 uppercase tracking-widest mb-1 font-sans">Your Reason for Rejection</p>
                        <p className="text-red-700 text-[14px] font-sans">{request.rejection_reason}</p>
                      </div>
                    )}
                  </div>
                ) : (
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
                );
              })()}

              {currentIndex === 4 && (
                <div className="bg-white border border-gray-100 shadow-sm p-8">
                  <h2 className="font-serif text-2xl font-bold mb-6 border-b border-gray-100 pb-4 text-[#0A1930]">Agreement Status</h2>
                  
                  {agreement?.client_confirmed ? (
                    <div className="space-y-6">
                      <div className="bg-orange-50 border border-orange-100 p-6 flex items-start gap-4">
                        <div className="w-8 h-8 rounded-full bg-[#C9822B] flex items-center justify-center shrink-0 mt-1">
                          <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                        <div>
                          <h3 className="font-bold text-gray-900 text-lg mb-1 font-sans">Proposal Accepted</h3>
                          <p className="text-gray-600 text-[14px] leading-relaxed font-sans">You have accepted the final proposal. The program is now active and the institute will contact you shortly.</p>
                        </div>
                      </div>
                    </div>
                  ) : agreement?.status === 'rejected' ? (
                    <div className="bg-red-50 border border-red-200 p-6 flex items-start gap-4">
                      <div className="w-8 h-8 rounded-full bg-red-500 flex items-center justify-center shrink-0 mt-1">
                        <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="font-bold text-red-800 text-lg mb-1 font-sans">Proposal Rejected</h3>
                        <p className="text-red-600 text-[14px] leading-relaxed font-sans">You have rejected the final proposal. The request has been terminated.</p>
                      </div>
                    </div>
                  ) : agreement?.program_manager_approved ? (
                    /* PM/Director have approved — client can now accept or reject */
                    <div className="space-y-6">
                      <div className="bg-blue-50 border border-blue-200 p-6 flex items-start gap-4">
                        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                          <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                        </div>
                        <div>
                          <h3 className="font-bold text-blue-800 text-lg mb-2 font-sans">Final Proposal Ready for Your Review</h3>
                          <p className="text-blue-700 text-[14px] mb-4 leading-relaxed font-sans">
                            The staff has prepared a final proposal document and it has been approved by the Program Manager. Please review the attached document below and make your final decision.
                          </p>
                          
                          {/* Show the staff's final document */}
                          {agreement.final_document_path && (
                            <div className="mb-4 p-4 bg-white border border-blue-100 rounded">
                              <p className="text-[11px] font-bold text-gray-500 uppercase tracking-[1px] mb-2 font-sans">Staff&apos;s Final Proposal Document</p>
                              <DownloadAttachment 
                                requestId={id} 
                                attachmentPath={agreement.final_document_path} 
                                label="View Final Proposal Document"
                                apiEndpoint={`/agreements/${id}/download`}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex gap-4">
                        <button 
                          onClick={async (e) => {
                            let reason = '';
                            while (!reason) {
                              const input = window.prompt('Are you sure you want to reject this proposal? This action cannot be undone.\n\nPlease provide a mandatory reason for rejection:');
                              if (input === null) return; // User cancelled
                              reason = input.trim();
                              if (!reason) alert('A rejection reason is required.');
                            }

                            e.target.disabled = true;
                            e.target.innerText = 'Rejecting...';
                            try {
                              await handleFetch(`/requests/${id}/client-final-decision`, {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ action: 'reject', reason })
                              });
                              alert('Proposal rejected. The request has been terminated.');
                              window.location.reload();
                            } catch (err) {
                              alert(`Error: ${err.message}`);
                              e.target.disabled = false;
                              e.target.innerText = 'Reject Proposal';
                            }
                          }}
                          className="flex-1 bg-white border-2 border-red-400 text-red-600 px-8 py-3.5 text-xs font-bold uppercase tracking-wider hover:bg-red-50 transition-colors shadow-sm font-sans"
                        >
                          Reject Proposal
                        </button>
                        <button 
                          onClick={async (e) => {
                            if (!confirm('Are you sure you want to accept this proposal? The program will be finalized.')) return;
                            e.target.disabled = true;
                            e.target.innerText = 'Accepting...';
                            try {
                              await handleFetch(`/requests/${id}/client-final-decision`, {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ action: 'accept' })
                              });
                              alert('Proposal accepted! The program is now active.');
                              window.location.reload();
                            } catch (err) {
                              alert(`Error: ${err.message}`);
                              e.target.disabled = false;
                              e.target.innerText = 'Accept Proposal';
                            }
                          }}
                          className="flex-1 bg-green-600 text-white px-8 py-3.5 text-xs font-bold uppercase tracking-wider hover:bg-green-500 transition-colors shadow-sm font-sans"
                        >
                          Accept Proposal
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* PM hasn't approved yet — show nothing to the client */
                    <div className="bg-white p-4 text-center text-gray-400 text-[13px] font-sans">
                      Your request is being processed. You will be notified once the final proposal is ready for your review.
                    </div>
                  )}
                </div>
              )}

              {currentIndex === 5 && (
                <div className="space-y-6">
                  <div className="bg-[#C9822B] border border-[#C9822B] p-8 flex items-start gap-4 shadow-sm">
                    <div className="text-3xl shrink-0">🎉</div>
                    <div>
                      <h3 className="font-bold text-white text-xl mb-2 font-sans">Training Program Confirmed!</h3>
                      <p className="text-white/90 text-[14px] mb-1 font-sans">Your training request has received <span className="text-white font-bold">final clearance</span> and is now scheduled.</p>
                      <p className="text-white/90 text-[14px] font-sans">The institute will contact you shortly to confirm the exact schedule and location. Thank you for choosing our training programs.</p>
                    </div>
                  </div>

                  {/* Display Meeting Schedules / Messages from Director/PM */}
                  {request.notifications && request.notifications.length > 0 && (
                    <div className="border border-gray-100 bg-white shadow-sm p-8 mt-6">
                      <h3 className="font-serif text-xl font-bold mb-4 text-[#0A1930]">Messages & Schedules</h3>
                      <div className="space-y-4">
                        {request.notifications.map((notif, idx) => (
                          <div key={idx} className="bg-blue-50 border border-blue-100 p-5 rounded-md flex items-start gap-3">
                            <div className="text-xl shrink-0 mt-1">
                              {notif.title.includes('Meeting') ? '📅' : '💬'}
                            </div>
                            <div>
                              <div className="text-[12px] font-bold text-blue-800 uppercase tracking-wider mb-1">{notif.title}</div>
                              <div className="text-[14px] text-blue-900 leading-relaxed font-sans whitespace-pre-wrap">{notif.message}</div>
                              <div className="text-[11px] text-blue-500 mt-2">{new Date(notif.created_at).toLocaleString()}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Discussion Hub for Client File Uploads */}
              {request?.staff_id && currentUserId && (
                <div className="bg-white border border-gray-100 shadow-sm p-8 mt-6">
                  <h2 className="font-serif text-2xl font-bold mb-6 border-b border-gray-100 pb-4 text-[#0A1930]">File Uploads & Staff Messages</h2>
                  <p className="text-[14px] text-gray-500 mb-6 font-sans">You can upload and view all requested files here. These files are preserved permanently for your records.</p>
                  <div className="h-[400px] border border-gray-200 overflow-hidden">
                    <DiscussionHub requestId={id} currentUserId={currentUserId} userRole="client" />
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
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-2 font-sans">Training Place</p>
                    <p className="text-[15px] font-medium text-gray-800 font-sans">{request.training_place || 'Not specified'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-2 font-sans">Tea Break</p>
                    <p className="text-[15px] font-medium text-gray-800 font-sans">{request.tea_break ? (request.tea_break === 'SSIG' ? 'Provided by SSIG' : 'Managed by Your Team') : 'Not specified'}</p>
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
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-2 font-sans">Attached Original Proposal</p>
                      <DownloadAttachment 
                        requestId={request.req_id} 
                        attachmentPath={request.attachment_path} 
                        label=""
                      />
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
