import React, { useState, useEffect } from 'react';
import { handleFetch } from '@/lib/api';
import ChatHub from './ChatHub';

export default function StaffWorkspace({ user, activeTab }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [selectedReqId, setSelectedReqId] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [agreementStatus, setAgreementStatus] = useState(null);
  const [milestones, setMilestones] = useState([]);
  
  // Escalation Modal State
  const [showRejectionModal, setShowRejectionModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  const fetchWorkspaceData = async (showLoader = true) => {
    if (showLoader) setLoading(true);
    try {
      const data = await handleFetch('/requests');
      
      const filteredReqs = (data.requests || []).filter(r => {
        const approval = r.request_approvals?.[0];
        const isNegotiating = approval && approval.step === 'staff_client_agreement' && approval.status === 'pending';
        const hasAgreement = r.agreement_documents && r.agreement_documents.status === 'pending_signature';
        const isSigned = r.agreement_documents && (r.agreement_documents.status === 'signed' || r.agreement_documents.status === 'approved');
        
        if (activeTab === 'staff_active') {
          // In negotiation, but no draft proposed yet
          return isNegotiating && !hasAgreement;
        } else if (activeTab === 'staff_signature') {
          // Draft proposed, waiting for signatures
          return isNegotiating && hasAgreement;
        } else if (activeTab === 'staff_history') {
          // Negotiation finished
          return approval && approval.step !== 'staff_client_agreement' || isSigned;
        }
        return false;
      });
      
      setRequests(filteredReqs);
      
      if (filteredReqs.length > 0 && !selectedReqId) {
        setSelectedReqId(filteredReqs[0].req_id);
      } else if (filteredReqs.length === 0) {
        setSelectedReqId(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkspaceData();
    setSelectedReqId(null);
  }, [activeTab]);

  // Fetch agreement status & milestones for selected request
  useEffect(() => {
    if (selectedReqId) {
      const req = requests.find(r => r.req_id === selectedReqId);
      setAgreementStatus(req?.agreement_documents || null);
      
      handleFetch(`/negotiation/${selectedReqId}/milestones`)
        .then(res => {
          if (res.milestones) setMilestones(res.milestones);
        })
        .catch(err => console.error("Milestones error", err));
    } else {
      setMilestones([]);
    }
  }, [selectedReqId, requests]);

  const toggleMilestone = async (milestoneId, currentStatus) => {
    const newStatus = currentStatus === 'agreed' ? 'pending' : 'agreed';
    try {
      await handleFetch(`/negotiation/milestones/${milestoneId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      // Refresh milestones
      const res = await handleFetch(`/negotiation/${selectedReqId}/milestones`);
      if (res.milestones) setMilestones(res.milestones);
    } catch (err) {
      alert("Failed to update milestone: " + err.message);
    }
  };

  const handleInitiateRejection = async () => {
    if (!rejectionReason.trim()) return alert("Please provide a reason.");
    setActionLoading(true);
    try {
      await handleFetch(`/escalations/${selectedReqId}/initiate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: rejectionReason })
      });
      setShowRejectionModal(false);
      setRejectionReason("");
      alert("Escalation sent to Program Manager.");
      await fetchWorkspaceData(false);
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleProposeAgreement = async () => {
    setActionLoading(true);
    try {
      await handleFetch(`/agreements/${selectedReqId}/propose`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      await fetchWorkspaceData(false);
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSignAgreement = async () => {
    setActionLoading(true);
    try {
      await handleFetch(`/agreements/${selectedReqId}/sign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      await fetchWorkspaceData(false);
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading && requests.length === 0) {
    return (
      <div className="flex w-full h-full items-center justify-center">
        <div className="w-11 h-11 border-[3px] border-white/10 border-t-[#E9ED2B] rounded-full animate-spin" />
      </div>
    );
  }

  const selectedReq = requests.find(r => r.req_id === selectedReqId);

  const columnTitles = {
    'staff_active': 'Active Negotiations',
    'staff_signature': 'Awaiting Signatures',
    'staff_history': 'Completed Programs'
  };

  return (
    <div className="flex w-full h-full gap-6 overflow-hidden px-10">
      
      {/* LEFT COLUMN: THE INBOX (30%) */}
      <section className="w-[350px] flex flex-col border-r border-white/10 pr-6 overflow-y-auto pb-6 custom-scrollbar h-full">
        <h2 className="text-[11px] font-extrabold text-[#8E8E93] uppercase tracking-[2px] mb-6 pl-2">
          {columnTitles[activeTab]} ({requests.length})
        </h2>
        
        <div className="flex flex-col gap-3">
          {requests.length === 0 ? (
            <p className="text-white/40 text-[13px] italic pl-2">List is clear.</p>
          ) : (
            requests.map(req => {
              const isSelected = req.req_id === selectedReqId;
              return (
                <button 
                  key={req.req_id}
                  onClick={() => setSelectedReqId(req.req_id)}
                  className={`text-left p-5 rounded-2xl transition-all duration-200 border ${
                    isSelected 
                      ? 'bg-[#1C1D24] border-[#E9ED2B]/50 shadow-[0_0_15px_rgba(233,237,43,0.1)]' 
                      : 'bg-[#111114] border-white/5 hover:border-white/20'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] font-extrabold text-[#E9ED2B] uppercase tracking-wider bg-[#E9ED2B]/10 px-2 py-0.5 rounded">
                      {activeTab === 'staff_history' ? 'SIGNED' : 'ACTIVE'}
                    </span>
                    <span className="text-[10px] text-[#8E8E93]">{new Date(req.created_at).toLocaleDateString()}</span>
                  </div>
                  <h3 className={`font-bold text-[15px] truncate ${isSelected ? 'text-white' : 'text-white/80'}`}>
                    {req.training_field}
                  </h3>
                  <p className="text-[12px] text-[#8E8E93] truncate mt-1">{req.organization_name}</p>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* RIGHT COLUMN: THE DOSSIER & CHAT (70%) */}
      <section className="flex-1 flex flex-col overflow-y-auto pb-6 pr-4 custom-scrollbar h-full">
        {!selectedReq ? (
          <div className="flex flex-1 items-center justify-center text-[#8E8E93]">Select a request to view details</div>
        ) : (
          <div className="flex flex-col gap-6 h-full">
            
            {/* Dossier Summary */}
            <div className="workspace-card rounded-[24px] p-6 relative flex-shrink-0">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h1 className="text-[24px] font-black leading-[1.1] tracking-[-0.5px] text-white mb-1">
                    {selectedReq.training_field}
                  </h1>
                  <p className="text-[14px] text-[#E9ED2B] font-bold">
                    {selectedReq.organization_name}
                  </p>
                </div>
                <div className="text-[12px] font-mono text-white/60 bg-white/5 px-3 py-1 rounded-md border border-white/10">
                  {selectedReq.req_id.split('-')[0].toUpperCase()}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-4">
                <div>
                  <p className="text-[9px] font-extrabold tracking-[2px] text-[#8E8E93] uppercase">Trainees</p>
                  <p className="text-[16px] font-bold text-white">{selectedReq.trainee_count}</p>
                </div>
                <div>
                  <p className="text-[9px] font-extrabold tracking-[2px] text-[#8E8E93] uppercase">Duration</p>
                  <p className="text-[16px] font-bold text-white">{selectedReq.training_duration}</p>
                </div>
                <div>
                  <p className="text-[9px] font-extrabold tracking-[2px] text-[#8E8E93] uppercase">Status</p>
                  <p className="text-[16px] font-bold text-[#E9ED2B] uppercase text-[12px] mt-1">{columnTitles[activeTab]}</p>
                </div>
              </div>
            </div>

            {/* ACTION HUB based on tab */}
            {activeTab === 'staff_active' && (
              <div className="flex flex-col flex-1 min-h-0 bg-[#0F0F11] border border-white/10 rounded-2xl overflow-hidden relative">
                
                {/* MILESTONES STEPPER & ESCALATION */}
                <div className="p-4 border-b border-white/10 bg-[#111114] flex flex-col gap-4">
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex flex-wrap gap-2 flex-1">
                      {milestones.map(m => (
                        <button 
                          key={m.milestone_id}
                          onClick={() => toggleMilestone(m.milestone_id, m.status)}
                          className={`px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider border transition-colors ${m.status === 'agreed' ? 'bg-[#E9ED2B] text-black border-[#E9ED2B]' : 'bg-transparent text-white/40 border-white/20 hover:border-white/50'}`}
                        >
                          {m.title}: {m.status === 'agreed' ? '✓' : 'Pending'}
                        </button>
                      ))}
                    </div>
                    
                    <div className="flex flex-col gap-2 shrink-0">
                      <button 
                        onClick={() => setShowRejectionModal(true)}
                        className="text-xs text-red-500 hover:text-red-400 font-bold uppercase tracking-wider text-right"
                      >
                        Reject / Escalate
                      </button>
                      <button 
                        onClick={handleProposeAgreement}
                        disabled={actionLoading}
                        className="bg-[#E9ED2B] text-black px-4 py-2 rounded font-extrabold uppercase text-[10px] tracking-wider hover:shadow-[0_0_15px_rgba(233,237,43,0.3)] transition-all disabled:opacity-50"
                      >
                        {actionLoading ? '...' : 'Propose Agreement'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-hidden">
                  <ChatHub requestId={selectedReq.req_id} currentUserId={user.user_id} />
                </div>
              </div>
            )}

            {activeTab === 'staff_signature' && (
              <div className="bg-[#0F0F11] rounded-2xl p-8 border border-[#E9ED2B]/30 flex-1 flex flex-col justify-center items-center text-center">
                <div className="w-16 h-16 rounded-full bg-[#E9ED2B]/10 flex items-center justify-center mb-6">
                  <span className="text-3xl">📝</span>
                </div>
                <h3 className="text-[20px] font-extrabold text-white uppercase tracking-[1px] mb-4">
                  Agreement Draft Proposed
                </h3>
                <p className="text-[#8E8E93] max-w-md mx-auto mb-8 leading-relaxed">
                  You have formally proposed the final terms based on your chat negotiations. The client must review and sign. Once they do, you will countersign to send it to the Program Manager.
                </p>
                
                <div className="flex gap-8 w-full max-w-lg mx-auto mb-8">
                  <div className={`flex-1 p-4 rounded-xl border ${agreementStatus?.client_confirmed ? 'border-green-500/50 bg-green-500/10' : 'border-white/10 bg-[#1A1A1D]'}`}>
                    <div className="text-[10px] font-extrabold uppercase tracking-[2px] text-[#8E8E93] mb-2">Client Signature</div>
                    <div className={`font-bold ${agreementStatus?.client_confirmed ? 'text-green-400' : 'text-[#E9ED2B]'}`}>
                      {agreementStatus?.client_confirmed ? 'SIGNED ✓' : 'AWAITING'}
                    </div>
                  </div>
                  <div className={`flex-1 p-4 rounded-xl border ${agreementStatus?.staff_confirmed ? 'border-green-500/50 bg-green-500/10' : 'border-white/10 bg-[#1A1A1D]'}`}>
                    <div className="text-[10px] font-extrabold uppercase tracking-[2px] text-[#8E8E93] mb-2">Your Signature</div>
                    <div className={`font-bold ${agreementStatus?.staff_confirmed ? 'text-green-400' : 'text-white/40'}`}>
                      {agreementStatus?.staff_confirmed ? 'SIGNED ✓' : 'PENDING'}
                    </div>
                  </div>
                </div>

                {!agreementStatus?.staff_confirmed && (
                  <button 
                    onClick={handleSignAgreement}
                    disabled={actionLoading}
                    className="bg-[#E9ED2B] text-black px-8 py-4 rounded-xl font-extrabold uppercase tracking-wider hover:shadow-[0_0_20px_rgba(233,237,43,0.3)] transition-all disabled:opacity-50"
                  >
                    {actionLoading ? 'Processing...' : 'Countersign Agreement'}
                  </button>
                )}
              </div>
            )}

            {activeTab === 'staff_history' && (
              <div className="bg-[#0F0F11] rounded-2xl p-6 border border-white/10">
                <h3 className="text-[14px] font-extrabold text-white uppercase tracking-[1px] mb-2 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                  Negotiation Completed
                </h3>
                <p className="text-[#8E8E93] text-[13px]">
                  This program has been successfully negotiated and signed by all parties. It is now in the hands of the Program Manager for final clearance or execution.
                </p>
              </div>
            )}

          </div>
        )}
      </section>

      {/* REJECTION MODAL */}
      {showRejectionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="bg-[#111114] border border-red-500/30 p-8 rounded-2xl max-w-lg w-full">
            <h3 className="text-xl font-bold text-red-500 mb-4">Escalate Rejection</h3>
            <p className="text-[#8E8E93] text-sm mb-6">
              You are about to initiate a rejection. This will be sent to the Program Manager for review. The client will not be notified yet.
            </p>
            <textarea 
              value={rejectionReason}
              onChange={e => setRejectionReason(e.target.value)}
              className="w-full bg-[#1C1D24] border border-white/10 rounded-xl p-4 text-white placeholder-white/30 outline-none focus:border-red-500/50 min-h-[120px] mb-6"
              placeholder="Provide a detailed reason for rejection..."
            />
            <div className="flex justify-end gap-4">
              <button 
                onClick={() => setShowRejectionModal(false)}
                className="px-6 py-2 rounded-xl text-white/60 hover:text-white"
              >
                Cancel
              </button>
              <button 
                onClick={handleInitiateRejection}
                disabled={actionLoading || !rejectionReason.trim()}
                className="bg-red-500 text-white px-6 py-2 rounded-xl font-bold uppercase tracking-wider hover:bg-red-600 transition-colors disabled:opacity-50"
              >
                {actionLoading ? 'Submitting...' : 'Submit to PM'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global styles for custom scrollbar within this component scope */}
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.2); }
      `}} />
    </div>
  );
}
