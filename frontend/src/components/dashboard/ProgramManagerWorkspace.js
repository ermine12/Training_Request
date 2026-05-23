import React, { useState, useEffect } from 'react';
import { handleFetch } from '@/lib/api';

export default function ProgramManagerWorkspace({ user, activeTab }) {
  const [requests, setRequests] = useState([]);
  const [staffMembers, setStaffMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [selectedReqId, setSelectedReqId] = useState(null);
  const [selectedStaff, setSelectedStaff] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [escalations, setEscalations] = useState([]);
  const [selectedEscalation, setSelectedEscalation] = useState(null);
  const [pmComment, setPmComment] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [milestones, setMilestones] = useState([]);

  const fetchWorkspaceData = async () => {
    try {
      setLoading(true);
      const [reqData, staffData] = await Promise.all([
        handleFetch('/requests'),
        handleFetch('/admin/users?role=staff')
      ]);
      
      // Filter requests based on the active tab
      const filteredReqs = (reqData.requests || []).filter(r => {
        const approval = r.request_approvals?.[0];
        
        if (activeTab === 'pm_assign') {
          // PM sees requests pending initial review (director_approval) AND
          // requests pending staff assignment (staff_assignment)
          return approval && (
            (approval.step === 'director_approval' && approval.status === 'pending') ||
            (approval.step === 'staff_assignment' && approval.status === 'pending')
          );
        } else if (activeTab === 'pm_active') {
          return approval && (approval.step === 'staff_client_agreement');
        } else if (activeTab === 'pm_final') {
          return approval && approval.step === 'program_manager_final_approval' && approval.status === 'pending';
        }
        return false;
      });
      
      setRequests(filteredReqs);
      setStaffMembers(staffData.users || []);
      
      if (filteredReqs.length > 0 && !selectedReqId) {
        setSelectedReqId(filteredReqs[0].req_id);
      } else if (filteredReqs.length === 0) {
        setSelectedReqId(null);
      }

      // Fetch pending escalations for PM tab
      if (activeTab === 'pm_escalations') {
        try {
          const escData = await handleFetch('/escalations/pending');
          setEscalations(escData.escalations || []);
          if (escData.escalations?.length > 0) {
            setSelectedEscalation(escData.escalations[0]);
          }
        } catch (e) { console.error('Escalations fetch error', e); }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkspaceData();
    setSelectedReqId(null); // reset selection on tab change
  }, [activeTab]);

  // Fetch milestones when a request is selected
  useEffect(() => {
    if (selectedReqId) {
      handleFetch(`/negotiation/${selectedReqId}/milestones`)
        .then(res => {
          if (res.milestones) setMilestones(res.milestones);
        })
        .catch(err => console.error("Milestones error", err));
    } else {
      setMilestones([]);
    }
  }, [selectedReqId]);

  const handleAssignStaff = async () => {
    if (!selectedStaff) {
      alert("Please select a Staff member first.");
      return;
    }
    setActionLoading(true);
    try {
      await handleFetch(`/requests/${selectedReqId}/pm-assign`, {
        method: 'POST',
        body: JSON.stringify({ staff_id: selectedStaff }),
        headers: { 'Content-Type': 'application/json' }
      });
      setSelectedStaff('');
      await fetchWorkspaceData();
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleApproveReject = async (action) => {
    setActionLoading(true);
    try {
      const body = { action };
      if (action === 'reject') {
        if (!rejectionReason.trim()) return alert('Please enter a rejection reason.');
        body.rejection_reason = rejectionReason;
      }
      await handleFetch(`/requests/${selectedReqId}/director-review`, {
        method: 'POST',
        body: JSON.stringify(body),
        headers: { 'Content-Type': 'application/json' }
      });
      setRejectionReason('');
      setShowRejectInput(false);
      await fetchWorkspaceData();
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleFinalClearance = async () => {
    setActionLoading(true);
    try {
      await handleFetch(`/requests/${selectedReqId}/pm-final`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      await fetchWorkspaceData();
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleEscalationAction = async (action) => {
    if (!pmComment.trim()) return alert('Please provide a comment.');
    if (!selectedEscalation) return;
    setActionLoading(true);
    try {
      await handleFetch(`/escalations/${selectedEscalation.escalation_id}/pm-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, pm_comment: pmComment })
      });
      setPmComment('');
      setSelectedEscalation(null);
      await fetchWorkspaceData();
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

  // Tab Titles
  const columnTitles = {
    'pm_assign': 'Awaiting Assignment',
    'pm_active': 'Active Negotiations',
    'pm_final': 'Awaiting Clearance',
    'pm_escalations': 'Rejection Escalations'
  };

  // ── ESCALATIONS VIEW ──
  if (activeTab === 'pm_escalations') {
    return (
      <div className="flex w-full h-full gap-6 overflow-hidden px-10">
        {/* LEFT: Escalation List */}
        <section className="w-[350px] flex flex-col border-r border-white/10 pr-6 overflow-y-auto pb-6 custom-scrollbar h-full">
          <h2 className="text-[11px] font-extrabold text-[#8E8E93] uppercase tracking-[2px] mb-6 pl-2">
            Pending Escalations ({escalations.length})
          </h2>
          <div className="flex flex-col gap-3">
            {escalations.length === 0 ? (
              <p className="text-white/40 text-[13px] italic pl-2">No pending escalations. ✓</p>
            ) : (
              escalations.map(esc => (
                <button
                  key={esc.escalation_id}
                  onClick={() => setSelectedEscalation(esc)}
                  className={`text-left p-5 rounded-2xl transition-all duration-200 border ${
                    selectedEscalation?.escalation_id === esc.escalation_id
                      ? 'bg-[#1C1D24] border-red-500/50'
                      : 'bg-[#111114] border-white/5 hover:border-white/20'
                  }`}
                >
                  <span className="text-[10px] font-extrabold text-red-500 uppercase tracking-wider bg-red-500/10 px-2 py-0.5 rounded block mb-2">
                    ESCALATION
                  </span>
                  <h3 className="font-bold text-[15px] text-white truncate">
                    {esc.training_requests?.training_field}
                  </h3>
                  <p className="text-[12px] text-[#8E8E93] mt-1 truncate">
                    Initiated by: {esc.users?.first_name} {esc.users?.last_name}
                  </p>
                </button>
              ))
            )}
          </div>
        </section>

        {/* RIGHT: Escalation Detail */}
        <section className="flex-1 flex flex-col overflow-y-auto pb-6 pr-4 custom-scrollbar h-full">
          {!selectedEscalation ? (
            <div className="flex flex-1 items-center justify-center text-[#8E8E93]">Select an escalation to review</div>
          ) : (
            <div className="workspace-card rounded-[24px] p-10">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
                <span className="text-[11px] font-extrabold text-red-500 uppercase tracking-[2px]">Rejection Escalation</span>
              </div>

              <h1 className="text-[32px] font-black text-white leading-tight mb-1">
                {selectedEscalation.training_requests?.training_field}
              </h1>
              <p className="text-[#E9ED2B] font-bold mb-8">
                Initiated by: {selectedEscalation.users?.first_name} {selectedEscalation.users?.last_name}
              </p>

              <div className="bg-[#1C1D24] border border-red-500/20 rounded-2xl p-6 mb-8">
                <p className="text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[2px] mb-3">Staff Rejection Reason</p>
                <p className="text-white leading-relaxed">{selectedEscalation.reason}</p>
              </div>

              <div className="bg-[#0F0F11] rounded-2xl p-6 border border-white/10">
                <h3 className="text-[14px] font-extrabold text-white uppercase tracking-[1px] mb-5">
                  Your Decision
                </h3>
                <textarea
                  value={pmComment}
                  onChange={e => setPmComment(e.target.value)}
                  className="w-full bg-[#1C1D24] border border-white/10 rounded-xl p-4 text-white placeholder-white/30 outline-none focus:border-[#E9ED2B]/50 min-h-[120px] mb-6"
                  placeholder="Add your comment before deciding..."
                />
                <div className="flex gap-4">
                  <button
                    onClick={() => handleEscalationAction('escalate')}
                    disabled={actionLoading || !pmComment.trim()}
                    className="flex-1 bg-red-500 text-white py-4 rounded-xl font-extrabold uppercase tracking-wider hover:bg-red-600 transition-colors disabled:opacity-50"
                  >
                    {actionLoading ? '...' : 'Escalate to Director'}
                  </button>
                  <button
                    onClick={() => handleEscalationAction('return')}
                    disabled={actionLoading || !pmComment.trim()}
                    className="flex-1 bg-[#1C1D24] text-white border border-white/20 py-4 rounded-xl font-extrabold uppercase tracking-wider hover:border-white/50 transition-colors disabled:opacity-50"
                  >
                    {actionLoading ? '...' : 'Return to Staff'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        <style dangerouslySetInnerHTML={{__html: `
          .custom-scrollbar::-webkit-scrollbar { width: 6px; }
          .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
          .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
        `}} />
      </div>
    );
  }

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
                    <span className="text-[10px] font-extrabold text-[#E9ED2B] uppercase tracking-wider bg-[#E9ED2B]/10 px-2 py-0.5 rounded">NEW</span>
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

            {/* ACTION HUB based on tab */}
            <div className="bg-[#0F0F11] rounded-2xl p-6 border border-white/10">
              {activeTab === 'pm_assign' && (
                <>
                  {/* Check which step the selected request is at */}
                  {selectedReq.request_approvals?.[0]?.step === 'director_approval' ? (
                    <>
                      <h3 className="text-[14px] font-extrabold text-white uppercase tracking-[1px] mb-5 flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-[#E9ED2B]"></div>
                        Initial Review
                      </h3>
                      <p className="text-[#8E8E93] text-[13px] mb-6">
                        This request is pending initial review. Approve to move it forward to Staff Assignment, or reject it.
                      </p>

                      {showRejectInput && (
                        <textarea
                          value={rejectionReason}
                          onChange={e => setRejectionReason(e.target.value)}
                          className="w-full bg-[#1A1A1D] border border-red-500/30 text-white p-4 rounded-xl text-[14px] outline-none focus:border-red-500 placeholder-white/30 min-h-[100px] mb-4"
                          placeholder="Reason for rejection..."
                        />
                      )}

                      <div className="flex gap-4">
                        <button
                          onClick={() => handleApproveReject('approve')}
                          disabled={actionLoading}
                          className="flex-1 bg-[#E9ED2B] text-black py-4 rounded-xl font-extrabold uppercase tracking-wider hover:shadow-[0_0_20px_rgba(233,237,43,0.3)] transition-all disabled:opacity-50"
                        >
                          {actionLoading ? '...' : 'Approve Request'}
                        </button>
                        {!showRejectInput ? (
                          <button
                            onClick={() => setShowRejectInput(true)}
                            className="flex-1 bg-[#1C1D24] text-red-400 border border-red-500/20 py-4 rounded-xl font-extrabold uppercase tracking-wider hover:border-red-500/50 transition-colors"
                          >
                            Reject
                          </button>
                        ) : (
                          <button
                            onClick={() => handleApproveReject('reject')}
                            disabled={actionLoading || !rejectionReason.trim()}
                            className="flex-1 bg-red-500 text-white py-4 rounded-xl font-extrabold uppercase tracking-wider hover:bg-red-600 transition-colors disabled:opacity-50"
                          >
                            {actionLoading ? '...' : 'Confirm Rejection'}
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <h3 className="text-[14px] font-extrabold text-white uppercase tracking-[1px] mb-5 flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-[#E9ED2B]"></div>
                        Assign Staff Member
                      </h3>
                      
                      <div className="flex items-end gap-5">
                        <div className="flex-1">
                          <label className="block text-[11px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Select Staff</label>
                          <div className="relative">
                            <select 
                              value={selectedStaff}
                              onChange={(e) => setSelectedStaff(e.target.value)}
                              className="w-full appearance-none bg-[#1A1A1D] border border-white/10 text-white p-4 rounded-xl text-[14px] outline-none focus:border-[#E9ED2B]"
                            >
                              <option value="">-- Choose available staff --</option>
                              {staffMembers.map(staff => (
                                <option key={staff.user_id} value={staff.user_id}>{staff.first_name} {staff.last_name} ({staff.email})</option>
                              ))}
                            </select>
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-white/50">▼</div>
                          </div>
                        </div>
                        
                        <button 
                          onClick={handleAssignStaff}
                          disabled={actionLoading}
                          className="bg-[#E9ED2B] text-black px-8 py-4 rounded-xl font-extrabold uppercase tracking-wider hover:shadow-[0_0_20px_rgba(233,237,43,0.3)] transition-all disabled:opacity-50"
                        >
                          {actionLoading ? 'Processing...' : 'Assign Staff'}
                        </button>
                      </div>
                    </>
                  )}
                </>
              )}

              {activeTab === 'pm_active' && (
                <>
                  <h3 className="text-[14px] font-extrabold text-white uppercase tracking-[1px] mb-2 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                    Negotiation Active
                  </h3>
                  <p className="text-[#8E8E93] text-[13px] mb-6">
                    This request is currently being negotiated between the assigned staff and the client.
                  </p>
                  
                  {/* Milestones Stepper Display */}
                  <div className="bg-[#111114] border border-white/5 rounded-xl p-6">
                    <h4 className="text-[10px] font-extrabold text-[#8E8E93] uppercase tracking-[2px] mb-4">Milestone Progress</h4>
                    <div className="flex flex-col gap-4">
                      {milestones.length === 0 ? (
                        <p className="text-white/40 text-[12px] italic">No milestones seeded yet.</p>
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

              {activeTab === 'pm_final' && (
                <>
                  <h3 className="text-[14px] font-extrabold text-white uppercase tracking-[1px] mb-5 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-[#E9ED2B]"></div>
                    Final Clearance Required
                  </h3>
                  <p className="text-[#8E8E93] text-[13px] mb-6">
                    Both the Client and Staff have signed the draft agreement. Review the details and grant final clearance to finalize the program.
                  </p>
                  <button 
                    onClick={handleFinalClearance}
                    disabled={actionLoading}
                    className="w-full bg-[#E9ED2B] text-black px-8 py-4 rounded-xl font-extrabold uppercase tracking-wider hover:shadow-[0_0_20px_rgba(233,237,43,0.3)] transition-all disabled:opacity-50"
                  >
                    {actionLoading ? 'Processing...' : 'Grant Final Clearance'}
                  </button>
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
