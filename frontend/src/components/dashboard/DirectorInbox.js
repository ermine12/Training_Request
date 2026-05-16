import { useState, useEffect } from 'react';
import { handleFetch } from '@/lib/api';

const GLASS = {
  background: 'rgba(60, 40, 120, 0.22)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: '1px solid rgba(255,255,255,0.13)',
  boxShadow: '0 20px 60px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.15)',
};

export default function DirectorInbox({ user }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);
  
  // Rejection State
  const [rejectionReason, setRejectionReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);
  
  // Approval State
  const [isApproving, setIsApproving] = useState(false);
  const [programManagers, setProgramManagers] = useState([]);
  const [selectedPM, setSelectedPM] = useState('');
  
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchInbox();
    fetchProgramManagers();
  }, []);

  const fetchProgramManagers = async () => {
    try {
      const data = await handleFetch('/admin/users?role=program_manager');
      setProgramManagers(data.users || []);
    } catch (err) {
      console.error("Failed to fetch Program Managers", err);
    }
  };

  const fetchInbox = async () => {
    try {
      const data = await handleFetch('/requests');
      // Filter ONLY requests that are currently waiting for Director Approval
      const pendingRequests = data.requests.filter(req => {
        const latestApproval = req.request_approvals?.[0];
        return latestApproval?.step === 'director_approval' && latestApproval?.status === 'pending';
      });
      setRequests(pendingRequests);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (id, originalPath) => {
    try {
      const token = localStorage.getItem('token');
      // Use window.open or fetch to trigger download. Fetch is better for auth headers.
      const response = await fetch(`http://localhost:3000/api/requests/${id}/download`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (!response.ok) throw new Error('Download failed');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      // Extract filename from path or default to document.pdf
      const filename = originalPath ? originalPath.split(/[\/\\]/).pop() : 'document.pdf';
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      alert("Failed to download attachment.");
    }
  };

  const submitDecision = async (action) => {
    if (action === 'reject' && !rejectionReason.trim()) {
      alert("Please provide a rejection reason.");
      return;
    }

    if (action === 'approve' && !selectedPM) {
      alert("Please select a Program Manager.");
      return;
    }

    setSubmitting(true);
    try {
      const bodyData = { action };
      if (action === 'reject') bodyData.rejection_reason = rejectionReason;
      if (action === 'approve') bodyData.program_manager_id = selectedPM;

      await handleFetch(`/requests/${selectedRequest.req_id}/director-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData)
      });
      
      // Close modal and refresh list
      setSelectedRequest(null);
      setIsRejecting(false);
      setIsApproving(false);
      setRejectionReason('');
      setSelectedPM('');
      fetchInbox();
    } catch (err) {
      alert(err.message || "An error occurred");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-white/50 text-center">Loading Inbox...</div>;
  }

  return (
    <div className="p-8">
      <div className="max-w-[1000px] mx-auto">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h2 className="text-[28px] font-bold text-white tracking-tight">Director Inbox</h2>
            <p className="text-[13px] text-white/40 mt-1 uppercase tracking-wider">
              {requests.length} Requests Awaiting Your Approval
            </p>
          </div>
        </div>

        {requests.length === 0 ? (
          <div className="text-center py-20 rounded-2xl" style={GLASS}>
            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4 border border-white/10">
              <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" className="text-white/30">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-[15px] font-medium text-white/70">Inbox is clean!</p>
            <p className="text-[13px] text-white/40 mt-1">No pending requests require your attention.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {requests.map(req => (
              <div 
                key={req.req_id}
                onClick={() => setSelectedRequest(req)}
                className="p-6 rounded-2xl cursor-pointer transition-all hover:-translate-y-1 hover:shadow-2xl border border-white/10 relative overflow-hidden group"
                style={{ background: 'rgba(20,15,35,0.4)', backdropFilter: 'blur(10px)' }}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="flex justify-between items-start mb-4 relative z-10">
                  <div>
                    <h3 className="text-[18px] font-bold text-white leading-tight">{req.organization_name}</h3>
                    <p className="text-[13px] text-[#e8724a] font-medium mt-1">CEO: {req.ceo_name}</p>
                  </div>
                  <div className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#d9933b]/20 text-[#d9933b] border border-[#d9933b]/30">
                    Needs Review
                  </div>
                </div>
                <div className="space-y-2 relative z-10">
                  <p className="text-[13px] text-white/70"><span className="text-white/40">Field:</span> {req.training_field}</p>
                  <p className="text-[13px] text-white/70"><span className="text-white/40">Trainees:</span> {req.trainee_count}</p>
                  <p className="text-[13px] text-white/70"><span className="text-white/40">Submitted:</span> {new Date(req.created_at).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* REVIEW MODAL */}
      {selectedRequest && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => !submitting && setSelectedRequest(null)} />
          <div className="relative w-full max-w-[700px] rounded-3xl overflow-hidden shadow-2xl animate-fade-in" style={GLASS}>
            
            {/* Header */}
            <div className="px-8 py-6 border-b border-white/10 flex justify-between items-center bg-white/5">
              <h3 className="text-[20px] font-bold text-white">Review Request</h3>
              <button onClick={() => !submitting && setSelectedRequest(null)} className="text-white/40 hover:text-white transition-colors">
                <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="p-8 max-h-[60vh] overflow-y-auto" style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(232,114,74,0.4) transparent' }}>
              <div className="grid grid-cols-2 gap-8 mb-8">
                <div>
                  <label className="text-[11px] font-bold text-white/40 uppercase tracking-wider">Organization</label>
                  <p className="text-[15px] text-white font-medium mt-1">{selectedRequest.organization_name}</p>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-white/40 uppercase tracking-wider">CEO Name</label>
                  <p className="text-[15px] text-white font-medium mt-1">{selectedRequest.ceo_name}</p>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-white/40 uppercase tracking-wider">Training Field</label>
                  <p className="text-[15px] text-white mt-1">{selectedRequest.training_field}</p>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-white/40 uppercase tracking-wider">Trainees & Duration</label>
                  <p className="text-[15px] text-white mt-1">{selectedRequest.trainee_count} Trainees for {selectedRequest.training_duration}</p>
                </div>
              </div>

              <div className="mb-8">
                <label className="text-[11px] font-bold text-white/40 uppercase tracking-wider">Training Goal</label>
                <div className="mt-2 p-4 rounded-xl bg-black/20 border border-white/5">
                  <p className="text-[14px] text-white/80 leading-relaxed">{selectedRequest.training_goal}</p>
                </div>
              </div>

              <div className="mb-8">
                <label className="text-[11px] font-bold text-white/40 uppercase tracking-wider">Expected Information</label>
                <div className="mt-2 p-4 rounded-xl bg-black/20 border border-white/5">
                  <p className="text-[14px] text-white/80 leading-relaxed">{selectedRequest.expected_information}</p>
                </div>
              </div>

              {selectedRequest.attachment_path && (
                <div className="mb-8">
                  <label className="text-[11px] font-bold text-white/40 uppercase tracking-wider mb-2 block">Attached Proposal</label>
                  <button 
                    onClick={() => handleDownload(selectedRequest.req_id, selectedRequest.attachment_path)}
                    className="flex items-center gap-3 px-5 py-3 rounded-xl bg-[#818cf8]/10 hover:bg-[#818cf8]/20 border border-[#818cf8]/30 transition-colors text-[#818cf8]"
                  >
                    <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <span className="text-[14px] font-bold">Download Attachment</span>
                  </button>
                </div>
              )}

              {/* Rejection Area */}
              {isRejecting && (
                <div className="mb-4 p-5 rounded-xl border border-red-500/30 bg-red-500/10 animate-fade-in">
                  <label className="text-[12px] font-bold text-red-400 uppercase tracking-wider mb-2 block">Reason for Rejection *</label>
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Please explain why this request is being rejected..."
                    className="glass-input w-full min-h-[100px] resize-none border-red-500/30 focus:border-red-500"
                  />
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="px-8 py-5 border-t border-white/10 bg-black/40 flex justify-end gap-3">
              {isRejecting ? (
                <>
                  <button 
                    onClick={() => setIsRejecting(false)} 
                    disabled={submitting}
                    className="px-6 py-2.5 rounded-xl text-white/70 hover:bg-white/10 transition-colors text-[13px] font-bold"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => submitDecision('reject')}
                    disabled={submitting || !rejectionReason.trim()}
                    className="px-6 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white transition-colors text-[13px] font-bold disabled:opacity-50 flex items-center gap-2"
                  >
                    {submitting ? 'Rejecting...' : 'Confirm Rejection'}
                  </button>
                </>
              ) : isApproving ? (
                <div className="flex items-center gap-3 w-full justify-between">
                  <div className="flex-1">
                    <select
                      value={selectedPM}
                      onChange={(e) => setSelectedPM(e.target.value)}
                      className="glass-input w-full"
                    >
                      <option value="">Select a Program Manager...</option>
                      {programManagers.map(pm => (
                        <option key={pm.user_id} value={pm.user_id}>
                          {pm.first_name} {pm.last_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-3">
                    <button 
                      onClick={() => setIsApproving(false)} 
                      disabled={submitting}
                      className="px-6 py-2.5 rounded-xl text-white/70 hover:bg-white/10 transition-colors text-[13px] font-bold"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={() => submitDecision('approve')}
                      disabled={submitting || !selectedPM}
                      className="px-8 py-2.5 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] text-white transition-colors text-[14px] font-bold shadow-[0_0_20px_rgba(34,197,94,0.3)] disabled:opacity-50"
                    >
                      {submitting ? 'Assigning...' : 'Confirm & Assign'}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <button 
                    onClick={() => { setIsRejecting(true); setIsApproving(false); }}
                    disabled={submitting}
                    className="px-6 py-2.5 rounded-xl border border-red-500/50 text-red-400 hover:bg-red-500/10 transition-colors text-[13px] font-bold"
                  >
                    Reject
                  </button>
                  <button 
                    onClick={() => { setIsApproving(true); setIsRejecting(false); }}
                    disabled={submitting}
                    className="px-8 py-2.5 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] text-white transition-colors text-[14px] font-bold shadow-[0_0_20px_rgba(34,197,94,0.3)]"
                  >
                    Approve Request
                  </button>
                </>
              )}
            </div>
            
          </div>
        </div>
      )}
    </div>
  );
}
