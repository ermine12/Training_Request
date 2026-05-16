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
          return approval && approval.step === 'program_manager_assignment' && approval.status === 'pending';
        } else if (activeTab === 'pm_active') {
          return approval && (approval.step === 'staff_assignment' || approval.step === 'staff_client_agreement');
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
    'pm_final': 'Awaiting Clearance'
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

              {activeTab === 'pm_active' && (
                <>
                  <h3 className="text-[14px] font-extrabold text-white uppercase tracking-[1px] mb-2 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                    Negotiation Active
                  </h3>
                  <p className="text-[#8E8E93] text-[13px]">
                    This request is currently being negotiated between the assigned staff and the client. Awaiting signed agreement.
                  </p>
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
