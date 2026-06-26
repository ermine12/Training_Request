import React, { useState, useEffect } from 'react';
import { handleFetch } from '@/lib/api';
// import ChatHub from './ChatHub'; // [OLD - replaced by DiscussionHub]

const STEPS = [
  'Request Submitted',
  'Director Approval',
  // 'Staff Negotiation', // [OLD - renamed to Discussion]
  'Staff Discussion',
  'PM Final Review',
  'Program Successful'
];

import DownloadAttachment from './DownloadAttachment';
import DiscussionHub from './DiscussionHub';

export default function JourneyView({ user }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchRequests = async () => {
    try {
      const data = await handleFetch('/requests');
      setRequests(data.requests || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  if (loading) {
    return (
      <div className="flex w-full h-full items-center justify-center">
        <div className="w-11 h-11 border-[3px] border-white/10 border-t-[#E9ED2B] rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex w-full h-full items-center justify-center">
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-6 rounded-2xl">
          <p className="font-bold">Error loading journey: {error}</p>
        </div>
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <div className="flex w-full h-full items-center justify-center">
        <div className="text-center">
          <svg className="w-16 h-16 mx-auto mb-4 text-white/20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          <p className="text-[#8E8E93] text-[15px] font-medium">No active programs found.</p>
          <p className="text-white/40 text-[13px] mt-2">Initialize a new request to start your journey.</p>
        </div>
      </div>
    );
  }

  const selectedReq = requests[selectedIndex];
  const currentApproval = selectedReq.request_approvals?.[0];

  // Map backend steps to the 5 UI steps
  let activeStepIndex = 0; // Request Submitted (Default)
  let isRejected = false;
  const agreementStatus = selectedReq?.agreement_documents;

  if (currentApproval) {
    isRejected = currentApproval.status === 'rejected' || agreementStatus?.status === 'rejected';

    if (currentApproval.step === 'director_approval') {
      activeStepIndex = 1;
    } else if (currentApproval.step === 'staff_assignment' || currentApproval.step === 'staff_client_agreement') {
      activeStepIndex = 2;
    } else if (currentApproval.step === 'program_manager_final_approval') {
      activeStepIndex = 3;
      if (currentApproval.status === 'approved' && agreementStatus?.client_confirmed) {
        activeStepIndex = 4;
      }
    }
  }

  const handleFinalDecision = async (actionType) => {
    setActionLoading(true);
    try {
      await handleFetch(`/requests/${selectedReq.req_id}/client-final-decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: actionType })
      });
      await fetchRequests();
      if (actionType === 'accept') {
        alert("Proposal accepted! The program is now active.");
      } else {
        alert("Proposal rejected. The request has been terminated.");
      }
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };


  return (
    <div className="flex w-full min-h-full">
      {/* LEFT: COMPACT HIGH-PRECISION STEPPER (Commented out per user request) */}
      {/* 
      <section className="relative flex flex-col justify-center w-[320px] pb-10">
        <div className="absolute left-[160px] top-[10%] bottom-[10%] w-[1px] bg-white/5"></div>

        {STEPS.map((stepLabel, idx) => {
          const isActive = idx === activeStepIndex;
          const isPast = idx < activeStepIndex;
          
          return (
            <div key={idx} className={`relative flex items-center w-full min-h-[70px] ${isActive ? 'active' : ''}`}>
              <div className={`w-[130px] text-right pr-8 text-[13px] z-10 transition-all duration-300 ${isActive ? 'font-extrabold text-white text-[14px]' : isPast ? 'font-bold text-[#8E8E93]' : 'font-medium text-white/30'}`}>
                {stepLabel}
              </div>
              
              {!isActive && (
                <div className={`absolute left-[160px] h-[1px] -translate-x-1/2 z-10 transition-all duration-300 ${isPast ? 'w-[12px] bg-[#8E8E93]' : 'w-[12px] bg-[#444]'}`}></div>
              )}
              
              {isActive && (
                <div className="absolute left-[160px] h-[1px] w-[16px] bg-[#E9ED2B] -translate-x-1/2 z-10 shadow-[0_0_5px_rgba(233,237,43,0.5)]"></div>
              )}

              {isActive && (
                <div className="absolute left-[160px] flex items-center z-20">
                  <svg className={`absolute left-[-35px] h-[120px] w-[60px] ${isRejected ? 'text-red-500' : 'text-[#E9ED2B]'}`} viewBox="0 0 60 120" fill="none">
                    <path d="M59 1 C28 1 1 25 1 60 C1 95 28 119 59 119" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                  
                  <div className="relative ml-[20px] h-[56px] w-[56px] rounded-full bg-[#0F0F11] flex items-center justify-center">
                    <div className={`absolute inset-[8px] rounded-full bg-[#1C1D24] border flex items-center justify-center ${isRejected ? 'border-red-500' : 'border-[#E9ED2B]'}`}>
                      {isRejected ? (
                        <svg className="text-red-500 w-[20px] h-[20px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M6 18L18 6M6 6l12 12"></path>
                        </svg>
                      ) : (
                        <svg className="text-[#E9ED2B] w-[20px] h-[20px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M19 9l-7 7-7-7"></path>
                        </svg>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {idx < STEPS.length - 1 && (
                <div className="absolute left-[160px] top-1/2 mt-[35px] h-[70px] flex flex-col justify-evenly">
                  {[1,2,3,4].map(i => (
                    <div key={i} className={`h-[1px] w-[6px] -translate-x-1/2 transition-colors ${isPast ? 'bg-[#444]' : 'bg-[#222]'}`}></div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </section>
      */}

      {/* RIGHT: THE CONTENT HUB */}
      <section className="flex-1 px-10 pb-20 flex flex-col justify-center gap-5">
        
        <div className="flex justify-between items-start">
          <div>
            <div className="flex items-center gap-3 mb-4">
              {selectedReq.organization_name && (
                <div className="h-8 w-8 rounded-full bg-[#2A2A2D] text-[#E9ED2B] flex items-center justify-center text-xs font-bold uppercase shadow-inner">
                  {selectedReq.organization_name.substring(0, 2)}
                </div>
              )}
              <div className="text-sm font-bold flex items-center gap-2 text-white">
                {selectedReq.organization_name || 'Individual Client'} <span className="text-blue-500 text-base">✓</span>
              </div>
              <div className="px-2 py-1 ml-2 rounded bg-white/5 border border-white/10 text-[10px] text-[#8E8E93] font-mono tracking-widest">
                ID: {selectedReq.req_id.split('-')[0].toUpperCase()}
              </div>
            </div>
            <div className="mt-2.5">
              <h1 className="text-[55px] font-black leading-[0.95] tracking-[-1px] text-white">
                {selectedReq.training_field || 'Training Program'}
              </h1>
              
              {/* Stats Row */}
              <div className="flex items-center gap-6 mt-6">
                <div>
                  <p className="text-[10px] font-extrabold tracking-[2px] text-[#8E8E93] uppercase mb-1">Trainees</p>
                  <p className="text-[16px] font-bold text-white">{selectedReq.trainee_count || 0}</p>
                </div>
                <div className="w-[1px] h-8 bg-white/10"></div>
                <div>
                  <p className="text-[10px] font-extrabold tracking-[2px] text-[#8E8E93] uppercase mb-1">Duration</p>
                  <p className="text-[16px] font-bold text-white">{selectedReq.training_duration || 'TBD'}</p>
                </div>
                <div className="w-[1px] h-8 bg-white/10"></div>
                <div>
                  <p className="text-[10px] font-extrabold tracking-[2px] text-[#8E8E93] uppercase mb-1">Proposed Date</p>
                  <p className="text-[16px] font-bold text-[#E9ED2B]">
                    {selectedReq.proposed_training_date ? new Date(selectedReq.proposed_training_date).toLocaleDateString() : 'TBD'}
                  </p>
                </div>
              </div>
            </div>
          </div>
          
          {/* Active Request Selector */}
          {requests.length > 1 && (
            <select 
              value={selectedIndex} 
              onChange={(e) => setSelectedIndex(Number(e.target.value))}
              className="bg-[#1C1D24] border border-white/20 text-white px-4 py-2.5 rounded-xl text-sm font-bold outline-none focus:border-[#E9ED2B] shadow-lg cursor-pointer"
            >
              {requests.map((r, i) => (
                <option key={r.req_id} value={i} className="bg-[#1C1D24] text-white">
                  {r.training_field || 'Program'} ({r.req_id.split('-')[0].toUpperCase()})
                </option>
              ))}
            </select>
          )}
        </div>

        {isRejected ? (
          <div className="workspace-card rounded-3xl p-8 mt-6 border border-red-500/30 bg-red-500/5">
            <div className="flex justify-between items-center mb-5">
              <span className="text-red-500 border border-red-500 px-2.5 py-1 rounded-md text-[11px] font-extrabold tracking-[1px]">REQUEST DENIED</span>
            </div>
            <div className="h-[1px] w-full bg-gradient-to-r from-red-500/20 to-transparent mb-6"></div>
            <h2 className="text-white text-xl mb-3 font-extrabold">Program Not Approved</h2>
            <p className="text-[#8E8E93] text-sm leading-[1.6]">
              {selectedReq.rejection_reason || "This request has been denied. Please contact support for more details or submit a new request."}
            </p>
          </div>
        ) : (
          <>
            {/* PRIVATE CHANNEL CARD */}
            <div className="workspace-card rounded-3xl p-8 mt-2">
              <div className="flex justify-between items-center mb-5">
                <span className="text-black bg-[#E9ED2B] px-2.5 py-1 rounded-md text-[11px] font-extrabold tracking-[1px]">PRIVATE CHANNEL</span>
                <span className="text-[#8E8E93] text-[12px] font-extrabold tracking-[2px] uppercase">ENCRYPTED</span>
              </div>
              <div className="h-[1px] w-full bg-gradient-to-r from-white/5 to-transparent mb-6"></div>
              
              {activeStepIndex < 2 ? (
                <>
                  <h2 className="text-white text-xl mb-3 font-extrabold">Awaiting Staff Assignment</h2>
                  <p className="text-[#8E8E93] text-sm leading-[1.6] max-w-[600px]">
                    Your secure negotiation chat is currently on standby. Once the Program Manager assigns a staff member, this space will unlock for direct communication.
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-white text-xl mb-3 font-extrabold">Discussion Active</h2>
                  <div className="text-[#8E8E93] text-sm leading-[1.6] max-w-[600px] mb-6">
                    <DiscussionHub requestId={selectedReq.req_id} currentUserId={user.user_id} userRole="client" />
                  </div>
                </>
              )}
            </div>

            {/* FINAL DECISION CARD */}
            {activeStepIndex >= 2 && agreementStatus?.program_manager_approved && !isRejected && (
              <div className="workspace-card rounded-3xl p-8 mt-6">
                <div className="flex justify-between items-center mb-5">
                  <span className="text-[#E9ED2B] border border-[#E9ED2B] px-2.5 py-1 rounded-md text-[11px] font-extrabold tracking-[1px]">FINAL REVIEW</span>
                  <span className="text-[#8E8E93] text-[12px] font-extrabold tracking-[2px] uppercase">{selectedReq.training_field}</span>
                </div>
                <div className="h-[1px] w-full bg-gradient-to-r from-white/5 to-transparent mb-6"></div>
                
                <h2 className="text-white text-xl mb-3 font-extrabold">Final Proposal Ready</h2>
                <p className="text-[#8E8E93] text-sm leading-[1.6] mb-6">
                  The Program Manager has cleared the final proposal for your training program. Please review the document below and provide your final decision.
                </p>

                {agreementStatus.final_document_path && (
                  <div className="mb-6">
                    <DownloadAttachment 
                      requestId={selectedReq.req_id} 
                      attachmentPath={agreementStatus.final_document_path} 
                      label="View Final Proposal Document"
                    />
                  </div>
                )}
                
                {agreementStatus?.client_confirmed ? (
                  <div className="mt-5 bg-green-500/10 border border-green-500/30 p-4 rounded-xl text-center">
                    <div className="text-green-400 font-bold mb-1">✓ Proposal Accepted</div>
                    <div className="text-sm text-green-400/80">You have accepted the final proposal. The program is now active.</div>
                  </div>
                ) : (
                  <div className="flex gap-4 mt-5">
                    <button 
                      onClick={() => handleFinalDecision('reject')}
                      disabled={actionLoading}
                      className="bg-transparent border border-red-500/50 text-red-500 px-8 py-[14px] rounded-full font-extrabold text-sm uppercase transition-all duration-300 hover:bg-red-500/10 opacity-90 hover:opacity-100 disabled:opacity-50 flex-1"
                    >
                      {actionLoading ? '...' : 'Reject'}
                    </button>
                    <button 
                      onClick={() => handleFinalDecision('accept')}
                      disabled={actionLoading}
                      className="bg-[#E9ED2B] text-black px-8 py-[14px] rounded-full font-extrabold text-sm uppercase transition-all duration-300 hover:shadow-[0_0_15px_rgba(233,237,43,0.3)] opacity-90 hover:opacity-100 disabled:opacity-50 flex-1"
                    >
                      {actionLoading ? 'Processing...' : 'Accept Proposal'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}

      </section>
    </div>
  );
}
