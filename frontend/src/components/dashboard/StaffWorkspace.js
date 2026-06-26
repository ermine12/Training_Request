import React, { useState, useEffect } from 'react';
import { handleFetch } from '@/lib/api';
// import ChatHub from './ChatHub'; // [OLD - replaced by DiscussionHub]
import DiscussionHub from './DiscussionHub';
import VerticalStepper from './VerticalStepper';
import DownloadAttachment from './DownloadAttachment';

export default function StaffWorkspace({ user, initialActiveTab = 'staff_active' }) {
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
  
  const [activeTab, setActiveTab] = useState(initialActiveTab); // staff_active, staff_submit, staff_history
  const [staffMessage, setStaffMessage] = useState('');
  const [finalDocument, setFinalDocument] = useState(null);
  
  // Local state for toggling the upload form inside the active tab
  const [isPreparingProposal, setIsPreparingProposal] = useState(false);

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
        } else if (activeTab === 'staff_submit') {
          // Draft proposed, waiting for signatures
          return isNegotiating && hasAgreement;
        } else if (activeTab === 'staff_history') {
          // Completed (approved/signed) OR rejected/terminated by anyone
          const agrDoc = r.agreement_documents;
          const isCompleted = agrDoc && (agrDoc.status === 'signed' || agrDoc.status === 'approved');
          const isRejected = approval && approval.status === 'rejected';
          const clientRejected = agrDoc && agrDoc.status === 'rejected';
          const isPastNegotiation = approval && approval.step !== 'staff_client_agreement' 
            && approval.step !== 'director_approval' 
            && approval.step !== 'staff_assignment'
            && !isNegotiating;
          return isCompleted || isRejected || clientRejected || isPastNegotiation;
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
    setIsPreparingProposal(false);
    fetchWorkspaceData();
    setSelectedReqId(null);
  }, [activeTab]);

  // Fetch agreement status & milestones for selected request
  useEffect(() => {
    if (selectedReqId) {
      const req = requests.find(r => r.req_id === selectedReqId);
      setAgreementStatus(req?.agreement_documents || null);
      setIsPreparingProposal(false); // reset when switching requests
      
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
      await handleFetch(`/escalations/${selectedReqId}/direct-reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: rejectionReason })
      });
      setShowRejectionModal(false);
      setRejectionReason("");
      alert("Request has been rejected. The client has been notified.");
      await fetchWorkspaceData(false);
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmitClearance = async () => {
    if (!finalDocument) {
      alert("Please upload the final proposal document before submitting.");
      return;
    }

    setActionLoading(true);
    try {
      const formData = new FormData();
      formData.append('final_document', finalDocument);
      if (staffMessage) {
        formData.append('staff_message', staffMessage);
      }

      const token = localStorage.getItem('token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';
      
      const response = await fetch(`${apiUrl}/agreements/${selectedReqId}/submit-clearance`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to submit clearance');
      }

      await fetchWorkspaceData(false);
      setStaffMessage('');
      setFinalDocument(null);
      setIsPreparingProposal(false);
      setActiveTab('staff_submit'); // move them to the submitted tab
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
    'staff_active': 'Active Discussions',
    'staff_submit': 'Submit Clearance',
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
                  <div className="dh-meta-label">End Date</div>
                  <div className="dh-meta-val">
                    {selectedReq.proposed_end_date ? new Date(selectedReq.proposed_end_date).toLocaleDateString() : 'N/A'}
                    {selectedReq.proposed_end_time ? ` at ${selectedReq.proposed_end_time}` : ''}
                  </div>
                </div>
                <div className="dh-meta-item">
                  <div className="dh-meta-label">Training Location</div>
                  <div className="dh-meta-val">{selectedReq.training_place || 'N/A'}</div>
                </div>
                <div className="dh-meta-item">
                  <div className="dh-meta-label">Tea Break</div>
                  <div className="dh-meta-val">{selectedReq.tea_break === 'ssig' ? 'Provided by SSIG' : selectedReq.tea_break === 'client' ? 'Managed by Client' : 'N/A'}</div>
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

                  {/* Rejection reason banner */}
                  {selectedReq.rejection_reason && (
                    <div className="mb-4 p-3 bg-red-900/10 border border-red-500/30 rounded">
                      <div className="text-[11px] font-bold text-red-400 uppercase tracking-wider mb-1">Rejection Reason</div>
                      <div className="text-[13px] text-red-300 leading-relaxed">{selectedReq.rejection_reason}</div>
                      {selectedReq.agreement_documents?.status === 'rejected' && (
                        <div className="text-[11px] text-red-400/70 mt-1 italic">— Rejected by Client</div>
                      )}
                    </div>
                  )}

                  <div className="section-label mb-2">📁 All Request Files</div>
                  <div className="space-y-2">
                    <DownloadAttachment 
                      requestId={selectedReq.req_id} 
                      attachmentPath={selectedReq.attachment_path} 
                      label="Client Initial Request Document"
                    />
                    {selectedReq.agreement_documents?.final_document_path && (
                      <DownloadAttachment 
                        requestId={selectedReq.req_id} 
                        attachmentPath={selectedReq.agreement_documents.final_document_path} 
                        label="Staff's Final Proposal Document"
                        apiEndpoint={`/agreements/${selectedReq.req_id}/download`}
                      />
                    )}
                  </div>
                </div>

                {/* ACTION HUB based on tab */}
                {activeTab === 'staff_active' && (
                  <div className="flex flex-col bg-[var(--dash-surface)] border border-[var(--dash-border)] h-full min-h-[500px]">
                    
                    {!isPreparingProposal ? (
                      <>
                        <div className="w-full flex-1 p-4">
                          <DiscussionHub requestId={selectedReq.req_id} currentUserId={user.user_id} userRole="staff" />
                        </div>
                        <div className="flex justify-end gap-4 border-t border-[var(--dash-border)] p-4 bg-[var(--dash-surface2)] mt-auto">
                          <button 
                            onClick={() => setShowRejectionModal(true)}
                            className="dash-btn btn-outline hover:text-[var(--dash-red)] hover:border-[var(--dash-red)] px-4 py-2"
                          >
                            Reject Request
                          </button>
                          <button 
                            onClick={() => setIsPreparingProposal(true)}
                            className="dash-btn btn-gold px-4 py-2"
                          >
                            Prepare Final Proposal
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="status-card text-center flex flex-col items-center py-12 flex-1">
                        <div className="w-16 h-16 rounded-full bg-[var(--dash-surface3)] border border-[var(--dash-border2)] flex items-center justify-center mb-6">
                          <span className="text-3xl">📝</span>
                        </div>
                        <div className="sc-title text-[20px] mb-4">
                          Submit Final Proposal
                        </div>
                        <div className="sc-body max-w-md mx-auto mb-8">
                          Upload the final drafted proposal document. This will be sent directly to the Program Manager and Director for final clearance, and then to the client for their final decision.
                        </div>
                        
                        <div className="w-full max-w-lg mx-auto text-left">
                          <label className="block text-[11px] font-bold text-[var(--dash-ink3)] uppercase tracking-[1px] mb-2">Final Proposal Document (PDF, Word, Excel, PPT)</label>
                          <input
                            type="file"
                            accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                            onChange={(e) => setFinalDocument(e.target.files[0])}
                            className="w-full bg-[var(--dash-surface2)] border border-[var(--dash-border)] p-3 text-[var(--dash-ink)] text-[13px] mb-4 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-[var(--dash-gold)] file:text-[var(--dash-bg)] hover:file:bg-[#e6a822]"
                          />

                          <label className="block text-[11px] font-bold text-[var(--dash-ink3)] uppercase tracking-[1px] mb-2 mt-4">Optional Message for PM</label>
                          <textarea
                            value={staffMessage}
                            onChange={(e) => setStaffMessage(e.target.value)}
                            placeholder="Add an optional message to the Program Manager before submitting..."
                            className="w-full bg-[var(--dash-surface2)] border border-[var(--dash-border)] p-4 text-[var(--dash-ink)] text-[13px] outline-none focus:border-[var(--dash-gold)] min-h-[100px] mb-4"
                          />
                          <div className="flex gap-4">
                            <button 
                              onClick={() => setIsPreparingProposal(false)}
                              disabled={actionLoading}
                              className="dash-btn btn-outline px-6 py-4"
                            >
                              Cancel
                            </button>
                            <button 
                              onClick={handleSubmitClearance}
                              disabled={actionLoading}
                              className="dash-btn btn-gold px-8 py-4 flex-1"
                            >
                              {actionLoading ? 'Processing...' : 'Submit to PM & Director'}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'staff_submit' && (
                  <div className="status-card text-center flex flex-col items-center py-12">
                    <div className="w-16 h-16 rounded-full bg-[var(--dash-surface3)] border border-[var(--dash-border2)] flex items-center justify-center mb-6">
                      <span className="text-3xl">📝</span>
                    </div>
                    <div className="sc-title text-[20px] mb-4">
                      Clearance Pending
                    </div>
                    <div className="w-full max-w-lg mx-auto bg-[var(--dash-greenbg)] border border-[var(--dash-green)] p-6 rounded mt-4">
                      <div className="text-[var(--dash-green)] font-bold text-lg mb-2">✓ Submitted Successfully</div>
                      <p className="text-[var(--dash-ink)] text-sm">The final proposal has been sent to the Program Manager and Director for clearance. Awaiting their review.</p>
                    </div>
                  </div>
                )}

                {activeTab === 'staff_history' && (
                  <div className="status-card">
                    <div className="sc-top">
                      <div className="sc-dot"></div>
                      {/* <div className="sc-title">Negotiation Completed</div> */}
                      <div className="sc-title">Discussion Completed</div>
                    </div>
                    <div className="sc-body">
                      {/* This program has been successfully negotiated and signed by all parties. It is now in the hands of the Program Manager for final clearance or execution. */}
                      This program has been successfully discussed and signed by all parties. It is now in the hands of the Program Manager for final clearance or execution.
                    </div>
                  </div>
                )}
              </div>
              
              {/* Right Sidebar: Stepper */}
              {/* <div className="w-[280px] shrink-0 border-l border-[var(--dash-border)]">
                <VerticalStepper 
                  request={selectedReq}
                  currentApproval={selectedReq.request_approvals?.[0]}
                  milestones={milestones}
                  onToggleMilestone={activeTab === 'staff_active' ? toggleMilestone : undefined}
                />
              </div> */}
            </div>
          </>
        )}
      </main>

      {/* REJECTION MODAL */}
      {showRejectionModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="bg-[var(--dash-surface)] border border-[var(--dash-redbg)] p-8 max-w-lg w-full">
            {/* [OLD] <h3 className="...">Escalate Rejection</h3> */}
            <h3 className="text-xl font-bold text-[var(--dash-red)] mb-2">Reject Request</h3>
            <p className="text-[var(--dash-ink3)] text-sm mb-6">
              {/* [OLD] You are about to initiate a rejection. This will be sent to the Program Manager for review. The client will not be notified yet. */}
              You are about to reject this request. The client will be notified immediately with your reason. This action cannot be undone.
            </p>
            <textarea 
              value={rejectionReason}
              onChange={e => setRejectionReason(e.target.value)}
              className="w-full bg-[var(--dash-surface2)] border border-[var(--dash-border)] p-4 text-[var(--dash-ink)] outline-none focus:border-[var(--dash-red)] min-h-[120px] mb-6"
              placeholder="Provide a clear reason for rejection that the client will see..."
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
                {/* [OLD] Submit to PM */}
                {actionLoading ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
