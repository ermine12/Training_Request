import React, { useState, useEffect } from 'react';
import { handleFetch } from '@/lib/api';
import ChatHub from './ChatHub';
import VerticalStepper from './VerticalStepper';
import DownloadAttachment from './DownloadAttachment';

export default function StaffWorkspace({ user, activeTab = 'staff_active' }) {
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
  
  // Message for PM
  const [staffMessage, setStaffMessage] = useState("");

  const fetchWorkspaceData = async (showLoader = true) => {
    if (showLoader) setLoading(true);
    try {
      const data = await handleFetch('/requests');
      
      const filteredReqs = (data.requests || []).filter(r => {
        const approval = r.request_approvals?.[0];
        const isNegotiating = approval && approval.step === 'staff_client_agreement' && approval.status === 'pending';
        const agrDoc = r.agreement_documents;
        const hasAgreement = agrDoc && agrDoc.status === 'pending_signature';
        const isSigned = agrDoc && (agrDoc.status === 'signed' || agrDoc.status === 'approved');
        
        if (activeTab === 'staff_active') {
          // In negotiation, no draft proposed yet
          return isNegotiating && !hasAgreement;
        } else if (activeTab === 'staff_signature') {
          // Draft proposed, waiting for signatures
          return isNegotiating && hasAgreement;
        } else if (activeTab === 'staff_history') {
          // Negotiation finished
          return isSigned || (approval && approval.step !== 'staff_client_agreement' && approval.step !== 'director_approval' && approval.step !== 'staff_assignment');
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
        .catch(err => console.error('Milestones error', err));
    } else {
      setMilestones([]);
      setAgreementStatus(null);
    }
  }, [selectedReqId, requests]);

  const toggleMilestone = async (milestoneId, currentStatus) => {
    const targetMilestone = milestones.find(m => m.milestone_id === milestoneId);
    if (!targetMilestone) return;

    const newStatus = currentStatus === 'agreed' ? 'pending' : 'agreed';

    // Enforce: Schedule must be agreed before Contract Sign-off
    if (newStatus === 'agreed' && targetMilestone.title === 'Contract Sign-off') {
      const scheduleMilestone = milestones.find(m => m.title === 'Logistics & Schedule');
      if (scheduleMilestone && scheduleMilestone.status !== 'agreed') {
        alert('You must agree on Logistics & Schedule before approving Contract Sign-off.');
        return;
      }
    }

    if (newStatus === 'pending' && targetMilestone.title === 'Logistics & Schedule') {
      const signoffMilestone = milestones.find(m => m.title === 'Contract Sign-off');
      if (signoffMilestone && signoffMilestone.status === 'agreed') {
        alert('You cannot revert Logistics & Schedule to pending while Contract Sign-off is agreed.');
        return;
      }
    }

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
    // Validate: all milestones must be agreed before proposing
    if (milestones.length > 0) {
      const allAgreed = milestones.every(m => m.status === 'agreed');
      if (!allAgreed) {
        alert('Please mark all negotiation milestones as agreed before proposing the final agreement.');
        return;
      }
    }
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ staff_message: staffMessage })
      });
      await fetchWorkspaceData(false);
      setStaffMessage('');
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading && requests.length === 0) {
    return (
      <div className="flex w-full h-full items-center justify-center">
        <div className="w-11 h-11 border-[3px] border-gray-200 border-t-[#E9ED2B] rounded-full animate-spin" />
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
    <>
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="sb-head">
          <div className="sb-section">
            <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
            {columnTitles[activeTab]}
            <span className="sb-count">{requests.length}</span>
          </div>
        </div>
        
        <div className="sb-list">
          {requests.length === 0 ? (
            <div className="text-[11px] text-center text-[var(--dash-ink3)] mt-4">List is clear.</div>
          ) : (
            requests.map(req => {
              const isSelected = req.req_id === selectedReqId;
              return (
                <div 
                  key={req.req_id}
                  onClick={() => setSelectedReqId(req.req_id)}
                  className={`req-card ${isSelected ? 'active' : ''}`}
                >
                  <div className="rc-top">
                    <div className={`rc-badge ${activeTab === 'staff_history' ? 'approved' : 'pending'}`}>
                      {activeTab === 'staff_history' ? 'SIGNED' : 'ACTIVE'}
                    </div>
                    <div className="rc-date">{new Date(req.created_at).toLocaleDateString()}</div>
                  </div>
                  <div className="rc-title">{req.training_field}</div>
                  <div className="rc-org">{req.organization_name}</div>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="dash-main">
        {!selectedReq ? (
          <div className="flex flex-1 h-full items-center justify-center text-[var(--dash-ink3)]">
            Select a request to view details
          </div>
        ) : (
          <>
            
            <div className="detail-hero shrink-0">
              <div className="dh-top">
                <div className="dh-breadcrumb">
                  <span>Dashboard</span> <span className="sep">/</span> 
                  {columnTitles[activeTab]} <span className="sep">/</span> 
                  Request {selectedReq.req_id.split('-')[0].toUpperCase()}
                </div>
                <div className="dh-id-block">
                  <div className="dh-id-label">Request ID</div>
                  <div className="dh-id">{selectedReq.req_id.split('-')[0].toUpperCase()}</div>
                </div>
              </div>

              <div className="dh-title mb-6">
                {selectedReq.training_field}
              </div>

              <div className="dh-meta">
                <div className="dh-meta-item">
                  <div className="dh-meta-label">Organization</div>
                  <div className="dh-meta-val gold">{selectedReq.organization_name}</div>
                </div>
                <div className="dh-meta-item">
                  <div className="dh-meta-label">Trainees</div>
                  <div className="dh-meta-val">{selectedReq.trainee_count}</div>
                </div>
                <div className="dh-meta-item">
                  <div className="dh-meta-label">Duration</div>
                  <div className="dh-meta-val">{selectedReq.training_duration}</div>
                </div>
                <div className="dh-meta-item">
                  <div className="dh-meta-label">Start Date</div>
                  <div className="dh-meta-val">{selectedReq.proposed_training_date ? new Date(selectedReq.proposed_training_date).toLocaleDateString() : 'N/A'}</div>
                </div>
                <div className="dh-meta-item">
                  <div className="dh-meta-label">End Date & Time</div>
                  <div className="dh-meta-val">
                    {selectedReq.proposed_end_date ? new Date(selectedReq.proposed_end_date).toLocaleDateString() : 'N/A'}
                    {selectedReq.proposed_end_time ? ` at ${selectedReq.proposed_end_time}` : ''}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-1">
              <div className="detail-body flex-1 pr-6">
                
                <div className="mb-6 bg-[var(--dash-surface2)] p-4 border border-[var(--dash-border)]">
                  <div className="mb-4">
                    <div className="section-label">Core Objectives</div>
                    <div className="text-[13px] text-[var(--dash-ink)]">{selectedReq.training_goal}</div>
                  </div>
                  <div className="mb-4">
                    <div className="section-label">Specific Topics</div>
                    <div className="text-[13px] text-[var(--dash-ink)]">{selectedReq.expected_information}</div>
                  </div>
                  <DownloadAttachment 
                    requestId={selectedReq.req_id} 
                    attachmentPath={selectedReq.attachment_path} 
                    label="Client Proposal Document"
                  />
                </div>

                {/* ACTION HUB based on tab */}
                {activeTab === 'staff_active' && (
                  <div className="flex flex-col bg-[var(--dash-surface)] border border-[var(--dash-border)] h-full min-h-[500px]">
                    
                    {/* ESCALATION ACTION ONLY */}
                    <div className="p-4 border-b border-[var(--dash-border)] bg-[var(--dash-surface)] flex justify-end gap-4">
                      <button 
                        onClick={() => setShowRejectionModal(true)}
                        className="text-xs text-[var(--dash-red)] hover:opacity-80 font-bold uppercase tracking-wider"
                      >
                        Reject / Escalate
                      </button>
                      <button 
                        onClick={handleProposeAgreement}
                        disabled={actionLoading}
                        className="dash-btn btn-gold px-4 py-2"
                      >
                        {actionLoading ? '...' : 'Propose Agreement'}
                      </button>
                    </div>

                    <div className="w-full flex-1">
                      <ChatHub requestId={selectedReq.req_id} currentUserId={user.user_id} />
                    </div>
                  </div>
                )}

                {activeTab === 'staff_signature' && (
                  <div className="status-card text-center flex flex-col items-center py-12">
                    <div className="w-16 h-16 rounded-full bg-[var(--dash-surface3)] border border-[var(--dash-border2)] flex items-center justify-center mb-6">
                      <span className="text-3xl">📝</span>
                    </div>
                    <div className="sc-title text-[20px] mb-4">
                      Agreement Draft Proposed
                    </div>
                    <div className="sc-body max-w-md mx-auto mb-8">
                      You have formally proposed the final terms based on your chat negotiations. The client must review and sign. Once they do, you will countersign to send it to the Program Manager.
                    </div>
                    
                    <div className="flex gap-8 w-full max-w-lg mx-auto mb-8">
                      <div className={`flex-1 p-4 border ${agreementStatus?.client_confirmed ? 'border-[var(--dash-green)] bg-[var(--dash-greenbg)]' : 'border-[var(--dash-border)] bg-[var(--dash-surface2)]'}`}>
                        <div className="ic-label">Client Signature</div>
                        <div className={`font-bold ${agreementStatus?.client_confirmed ? 'text-[var(--dash-green)]' : 'text-[var(--dash-ink)]'}`}>
                          {agreementStatus?.client_confirmed ? 'SIGNED ✓' : 'AWAITING'}
                        </div>
                      </div>
                      <div className={`flex-1 p-4 border ${agreementStatus?.staff_confirmed ? 'border-[var(--dash-green)] bg-[var(--dash-greenbg)]' : 'border-[var(--dash-border)] bg-[var(--dash-surface2)]'}`}>
                        <div className="ic-label">Your Signature</div>
                        <div className={`font-bold ${agreementStatus?.staff_confirmed ? 'text-[var(--dash-green)]' : 'text-[var(--dash-ink3)]'}`}>
                          {agreementStatus?.staff_confirmed ? 'SIGNED ✓' : 'PENDING'}
                        </div>
                      </div>
                    </div>

                    {!agreementStatus?.staff_confirmed && (
                      <div className="w-full max-w-lg mx-auto">
                        <textarea
                          value={staffMessage}
                          onChange={(e) => setStaffMessage(e.target.value)}
                          placeholder="Add an optional message to the Program Manager before submitting..."
                          className="w-full bg-[var(--dash-surface2)] border border-[var(--dash-border)] p-4 text-[var(--dash-ink)] text-[13px] outline-none focus:border-[var(--dash-gold)] min-h-[100px] mb-4"
                        />
                        <button 
                          onClick={handleSignAgreement}
                          disabled={actionLoading}
                          className="dash-btn btn-gold px-8 py-4 w-full"
                        >
                          {actionLoading ? 'Processing...' : 'Countersign & Submit to PM'}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'staff_history' && (
                  <div className="status-card">
                    <div className="sc-top">
                      <div className="sc-dot"></div>
                      <div className="sc-title">Negotiation Completed</div>
                    </div>
                    <div className="sc-body">
                      This program has been successfully negotiated and signed by all parties. It is now in the hands of the Program Manager for final clearance or execution.
                    </div>
                  </div>
                )}
              </div>
              
              {/* Right Sidebar: Stepper */}
              <div className="w-[280px] shrink-0 border-l border-[var(--dash-border)]">
                <VerticalStepper 
                  request={selectedReq}
                  currentApproval={selectedReq.request_approvals?.[0]}
                  milestones={milestones}
                  onToggleMilestone={activeTab === 'staff_active' ? toggleMilestone : undefined}
                />
              </div>
            </div>
          </>
        )}
      </main>

      {/* REJECTION MODAL */}
      {showRejectionModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="bg-[var(--dash-surface)] border border-[var(--dash-redbg)] p-8 max-w-lg w-full">
            <h3 className="text-xl font-bold text-[var(--dash-red)] mb-4">Escalate Rejection</h3>
            <p className="text-[var(--dash-ink3)] text-sm mb-6">
              You are about to initiate a rejection. This will be sent to the Program Manager for review. The client will not be notified yet.
            </p>
            <textarea 
              value={rejectionReason}
              onChange={e => setRejectionReason(e.target.value)}
              className="w-full bg-[var(--dash-surface2)] border border-[var(--dash-border)] p-4 text-[var(--dash-ink)] outline-none focus:border-[var(--dash-red)] min-h-[120px] mb-6"
              placeholder="Provide a detailed reason for rejection..."
            />
            <div className="flex justify-end gap-4">
              <button 
                onClick={() => setShowRejectionModal(false)}
                className="dash-btn btn-outline"
              >
                Cancel
              </button>
              <button 
                onClick={handleInitiateRejection}
                disabled={actionLoading || !rejectionReason.trim()}
                className="dash-btn btn-danger"
              >
                {actionLoading ? 'Submitting...' : 'Submit to PM'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
