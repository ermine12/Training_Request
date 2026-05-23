import React, { useState, useEffect } from 'react';
import { handleFetch } from '@/lib/api';

export default function DirectorInbox({ user, activeTab = 'inbox' }) {
  const [requests, setRequests] = useState([]);
  const [programManagers, setProgramManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [selectedReqId, setSelectedReqId] = useState(null);
  const [selectedPM, setSelectedPM] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [milestones, setMilestones] = useState([]);

  const fetchInboxData = async () => {
    try {
      setLoading(true);
      const [reqData, pmData] = await Promise.all([
        handleFetch('/requests'),
        handleFetch('/admin/users?role=program_manager')
      ]);
      
      // Filter requests based on activeTab
      const pendingReqs = (reqData.requests || []).filter(r => {
        const approval = r.request_approvals?.[0];
        if (activeTab === 'inbox') {
          return approval && approval.step === 'director_approval' && approval.status === 'pending';
        } else if (activeTab === 'director_active') {
          return approval && (approval.step === 'staff_assignment' || approval.step === 'staff_client_agreement' || approval.step === 'program_manager_final_approval');
        } else if (activeTab === 'history') {
          return (approval && approval.step === 'program_manager_final_approval' && approval.status === 'approved') || 
                 (approval && approval.status === 'rejected');
        }
        return false;
      });
      
      setRequests(pendingReqs);
      setProgramManagers(pmData.users || []);
      
      if (pendingReqs.length > 0 && !selectedReqId) {
        setSelectedReqId(pendingReqs[0].req_id);
      } else if (pendingReqs.length === 0) {
        setSelectedReqId(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInboxData();
    setSelectedReqId(null);
  }, [activeTab]);

  // Fetch milestones when a request is selected
  useEffect(() => {
    if (selectedReqId && (activeTab === 'director_active' || activeTab === 'history')) {
      handleFetch(`/negotiation/${selectedReqId}/milestones`)
        .then(res => {
          if (res.milestones) setMilestones(res.milestones);
        })
        .catch(err => console.error("Milestones error", err));
    } else {
      setMilestones([]);
    }
  }, [selectedReqId, activeTab]);

  const handleAction = async (actionType) => {
    if (actionType === 'approve' && !selectedPM) {
      alert("Please select a Program Manager first.");
      return;
    }
    if (actionType === 'reject' && !rejectionReason.trim()) {
      alert("Please provide a reason for rejection.");
      return;
    }

    setActionLoading(true);
    try {
      await handleFetch(`/requests/${selectedReqId}/director-review`, {
        method: 'POST',
        body: JSON.stringify({
          action: actionType,
          program_manager_id: actionType === 'approve' ? selectedPM : undefined,
          rejection_reason: actionType === 'reject' ? rejectionReason : undefined
        }),
        headers: { 'Content-Type': 'application/json' }
      });
      
      // Reset state and refresh
      setShowRejectInput(false);
      setRejectionReason('');
      setSelectedPM('');
      await fetchInboxData();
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
  const isArchive = activeTab === 'history';

  return (
    <div className="flex w-full h-full gap-6 overflow-hidden">
      
      {/* LEFT COLUMN: THE INBOX (30%) */}
      <section className="w-[350px] flex flex-col border-r border-white/10 pr-6 overflow-y-auto pb-6 custom-scrollbar h-full">
        <h2 className="text-[11px] font-extrabold text-[#8E8E93] uppercase tracking-[2px] mb-6 pl-2">
          {activeTab === 'history' ? `Archived History (${requests.length})` : `Pending Approval (${requests.length})`}
        </h2>
        
        <div className="flex flex-col gap-3">
          {requests.length === 0 ? (
            <p className="text-white/40 text-[13px] italic pl-2">Inbox is clear.</p>
          ) : (
            requests.map(req => {
              const isSelected = req.req_id === selectedReqId;
              return (
                <button 
                  key={req.req_id}
                  onClick={() => { setSelectedReqId(req.req_id); setShowRejectInput(false); }}
                  className={`text-left p-5 rounded-2xl transition-all duration-200 border ${
                    isSelected 
                      ? 'bg-[#1C1D24] border-[#E9ED2B]/50 shadow-[0_0_15px_rgba(233,237,43,0.1)]' 
                      : 'bg-[#111114] border-white/5 hover:border-white/20'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded ${isArchive ? 'bg-white/10 text-white/60' : 'bg-[#E9ED2B]/10 text-[#E9ED2B]'}`}>
                      {isArchive ? 'ARCHIVED' : 'NEW'}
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

      {/* RIGHT COLUMN: THE DOSSIER (70%) */}
      <section className="flex-1 flex flex-col overflow-y-auto pb-6 pr-4 custom-scrollbar h-full">
        {!selectedReq ? (
          <div className="flex flex-1 items-center justify-center text-[#8E8E93]">Select a request to view details</div>
        ) : (
          <div className="workspace-card rounded-[24px] p-10 relative">
            
            <div className="absolute top-10 right-10 flex flex-col items-end">
               <div className="text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[2px] mb-1">Request ID</div>
               <div className="text-[14px] font-mono text-white/60 bg-white/5 px-3 py-1 rounded-md border border-white/10">
                 {selectedReq.req_id.split('-')[0].toUpperCase()}
               </div>
            </div>

            <h1 className="text-[40px] font-black leading-[1.1] tracking-[-1px] text-white max-w-[80%] mb-2">
              {selectedReq.training_field}
            </h1>
            <p className="text-[16px] text-[#E9ED2B] font-bold mb-8">
              {selectedReq.organization_name} <span className="text-white/40 font-normal">|</span> {selectedReq.ceo_name}
            </p>

            <div className="grid grid-cols-3 gap-6 mb-10 pb-8 border-b border-white/10">
              <div>
                <p className="text-[10px] font-extrabold tracking-[2px] text-[#8E8E93] uppercase mb-2">Trainees</p>
                <p className="text-[20px] font-bold text-white">{selectedReq.trainee_count}</p>
              </div>
              <div>
                <p className="text-[10px] font-extrabold tracking-[2px] text-[#8E8E93] uppercase mb-2">Duration</p>
                <p className="text-[20px] font-bold text-white">{selectedReq.training_duration}</p>
              </div>
              <div>
                <p className="text-[10px] font-extrabold tracking-[2px] text-[#8E8E93] uppercase mb-2">Proposed Date</p>
                <p className="text-[20px] font-bold text-white">
                  {selectedReq.proposed_training_date ? new Date(selectedReq.proposed_training_date).toLocaleDateString() : 'N/A'}
                </p>
              </div>
            </div>

            <div className="mb-8">
              <h3 className="text-[12px] font-extrabold tracking-[2px] text-[#8E8E93] uppercase mb-3">Core Objectives</h3>
              <p className="text-[15px] text-white/80 leading-relaxed bg-[#111114] p-5 rounded-xl border border-white/5">
                {selectedReq.training_goal}
              </p>
            </div>

            <div className="mb-10">
              <h3 className="text-[12px] font-extrabold tracking-[2px] text-[#8E8E93] uppercase mb-3">Specific Topics</h3>
              <p className="text-[15px] text-white/80 leading-relaxed bg-[#111114] p-5 rounded-xl border border-white/5">
                {selectedReq.expected_information}
              </p>
            </div>

            {/* ACTION HUB */}
            <div className="bg-[#0F0F11] rounded-2xl p-6 border border-white/10">
              {activeTab === 'inbox' ? (
                <>
                  <h3 className="text-[14px] font-extrabold text-white uppercase tracking-[1px] mb-5 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-[#E9ED2B]"></div>
                    Director Decision Required
                  </h3>
                  
                  {showRejectInput && (
                    <div className="mb-6 animate-fade-in">
                      <label className="block text-[11px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Rejection Reason</label>
                      <textarea 
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        placeholder="Provide a reason for rejecting this request..."
                        className="w-full bg-[#1A1A1D] border border-red-500/30 text-white p-4 rounded-xl text-[14px] outline-none focus:border-red-500 min-h-[100px]"
                      />
                    </div>
                  )}

                  <div className="flex gap-4">
                    {!showRejectInput ? (
                      <>
                        <div className="flex-1">
                          <label className="block text-[11px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Assign Program Manager</label>
                          <select 
                            value={selectedPM}
                            onChange={(e) => setSelectedPM(e.target.value)}
                            className="w-full bg-[#1A1A1D] border border-white/10 text-white p-4 rounded-xl text-[14px] outline-none focus:border-[#E9ED2B]"
                          >
                            <option value="">-- Select Manager --</option>
                            {programManagers.map(pm => (
                              <option key={pm.user_id} value={pm.user_id}>{pm.first_name} {pm.last_name}</option>
                            ))}
                          </select>
                        </div>
                        <button 
                          onClick={() => handleAction('approve')}
                          disabled={actionLoading || !selectedPM}
                          className="flex-1 bg-[#E9ED2B] text-black py-4 rounded-xl font-extrabold uppercase tracking-wider hover:shadow-[0_0_20px_rgba(233,237,43,0.3)] transition-all disabled:opacity-50"
                        >
                          {actionLoading ? 'Processing...' : 'Approve Request'}
                        </button>
                        <button 
                          onClick={() => setShowRejectInput(true)}
                          className="flex-1 bg-[#1C1D24] text-red-400 border border-red-500/20 py-4 rounded-xl font-extrabold uppercase tracking-wider hover:border-red-500/50 transition-colors"
                        >
                          Reject
                        </button>
                      </>
                    ) : (
                      <>
                        <button 
                          onClick={() => handleAction('reject')}
                          disabled={actionLoading || !rejectionReason}
                          className="flex-1 bg-red-500 text-white py-4 rounded-xl font-extrabold uppercase tracking-wider hover:bg-red-600 transition-colors disabled:opacity-50"
                        >
                          {actionLoading ? 'Processing...' : 'Confirm Rejection'}
                        </button>
                        <button 
                          onClick={() => setShowRejectInput(false)}
                          className="px-8 bg-[#1C1D24] text-white/60 py-4 rounded-xl font-extrabold uppercase tracking-wider hover:text-white transition-colors"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <h3 className="text-[14px] font-extrabold text-white uppercase tracking-[1px] mb-2 flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${activeTab === 'director_active' ? 'bg-blue-500 animate-pulse' : 'bg-green-500'}`}></div>
                    {activeTab === 'director_active' ? 'Active Negotiation in Progress' : 'Request Completed / Closed'}
                  </h3>
                  <p className="text-[#8E8E93] text-[13px] mb-6">
                    {activeTab === 'director_active' 
                      ? 'The assigned staff and PM are handling this request. You can monitor the negotiation milestones below.'
                      : 'This request has reached its final state.'}
                  </p>
                  
                  {/* Milestones Stepper Display */}
                  <div className="bg-[#111114] border border-white/5 rounded-xl p-6">
                    <h4 className="text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[2px] mb-4">Milestone Progress</h4>
                    <div className="flex flex-col gap-4">
                      {milestones.length === 0 ? (
                        <p className="text-white/40 text-[12px] italic">No milestones seeded yet or negotiation hasn't started.</p>
                      ) : (
                        milestones.map(m => (
                          <div key={m.milestone_id} className="flex items-center gap-3">
                            <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${m.status === 'agreed' ? 'border-green-500 bg-green-500/20' : 'border-[#8E8E93]'}`}>
                              {m.status === 'agreed' && <div className="w-2 h-2 rounded-full bg-green-500" />}
                            </div>
                            <span className={`text-[14px] font-bold ${m.status === 'agreed' ? 'text-white' : 'text-[#8E8E93]'}`}>
                              {m.title}
                            </span>
                            <span className="ml-auto text-[10px] font-extrabold uppercase tracking-wider text-white/40">
                              {m.status === 'agreed' ? '✓ Agreed' : 'Pending'}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </section>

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
