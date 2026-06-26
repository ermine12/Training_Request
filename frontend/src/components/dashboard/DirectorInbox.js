import React, { useState, useEffect } from 'react';
import { handleFetch } from '@/lib/api';
import VerticalStepper from './VerticalStepper';
import DownloadAttachment from './DownloadAttachment';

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
  const [meetingDate, setMeetingDate] = useState('');
  const [meetingTime, setMeetingTime] = useState('');
  const [meetingLocation, setMeetingLocation] = useState('');
  const [meetingNotes, setMeetingNotes] = useState('');
  const [showMeetingForm, setShowMeetingForm] = useState(false);
  const [meetingSuccess, setMeetingSuccess] = useState(false);
  const [meetingScheduled, setMeetingScheduled] = useState(false);
  const [meetingInfo, setMeetingInfo] = useState(null);

  const fetchInboxData = async () => {
    try {
      setLoading(true);
      if (activeTab === 'director_escalations') {
        const escData = await handleFetch('/escalations/pending');
        const pendingReqs = (escData.escalations || []).map(esc => ({
          ...esc.training_requests,
          escalation: esc
        }));
        setRequests(pendingReqs);
        if (pendingReqs.length > 0 && !selectedReqId) {
          setSelectedReqId(pendingReqs[0].req_id);
        } else if (pendingReqs.length === 0) {
          setSelectedReqId(null);
        }
      } else {
        const [reqData, staffData] = await Promise.all([
          handleFetch('/requests'),
          handleFetch('/admin/users?role=staff')
        ]);
        
        // Filter requests based on activeTab
        const pendingReqs = (reqData.requests || []).filter(r => {
          const approval = r.request_approvals?.[0];
          if (activeTab === 'inbox') {
            return approval && approval.step === 'director_approval' && approval.status === 'pending';
          } else if (activeTab === 'director_active') {
            return approval && (
              approval.step === 'staff_assignment' || 
              approval.step === 'staff_client_agreement' || 
              (approval.step === 'program_manager_final_approval' && approval.status === 'pending')
            );
          } else if (activeTab === 'history') {
            const agrDoc = r.agreement_documents;
            const finallyApproved = approval && approval.step === 'program_manager_final_approval' && approval.status === 'approved';
            const rejected = approval && approval.status === 'rejected';
            const clientRejected = agrDoc && agrDoc.status === 'rejected';
            return finallyApproved || rejected || clientRejected;
          }
          return false;
        });
        
        setRequests(pendingReqs);
        setProgramManagers(staffData.users || []);
        
        if (pendingReqs.length > 0 && !selectedReqId) {
          setSelectedReqId(pendingReqs[0].req_id);
        } else if (pendingReqs.length === 0) {
          setSelectedReqId(null);
        }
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
    if (selectedReqId && (activeTab === 'director_active' || activeTab === 'history' || activeTab === 'director_escalations')) {
      handleFetch(`/negotiation/${selectedReqId}/milestones`)
        .then(res => {
          if (res.milestones) setMilestones(res.milestones);
        })
        .catch(err => console.error("Milestones error", err));
    } else {
      setMilestones([]);
    }
  }, [selectedReqId, activeTab]);

  // Check if a meeting has been scheduled for the selected request
  useEffect(() => {
    if (selectedReqId) {
      handleFetch(`/notifications/meeting-status/${selectedReqId}`)
        .then(res => {
          setMeetingScheduled(res.scheduled);
          setMeetingInfo(res.meeting);
        })
        .catch(() => {
          setMeetingScheduled(false);
          setMeetingInfo(null);
        });
    } else {
      setMeetingScheduled(false);
      setMeetingInfo(null);
    }
  }, [selectedReqId]);

  const handleAction = async (actionType) => {
    if (actionType === 'reject' && !rejectionReason.trim()) {
      alert("Please provide a reason for rejection.");
      return;
    }

    setActionLoading(true);
    try {
      if (actionType === 'assign') {
        await handleFetch(`/requests/${selectedReqId}/pm-assign`, {
          method: 'POST',
          body: JSON.stringify({ staff_id: selectedPM }),
          headers: { 'Content-Type': 'application/json' }
        });
      } else {
        await handleFetch(`/requests/${selectedReqId}/director-review`, {
          method: 'POST',
          body: JSON.stringify({
            action: actionType,
            rejection_reason: rejectionReason
          }),
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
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

  const handleEscalationAction = async (actionType) => {
    const req = requests.find(r => r.req_id === selectedReqId);
    if (!req || !req.escalation) return;

    if (!rejectionReason.trim()) {
      alert("Please provide your final comment or reason.");
      return;
    }

    setActionLoading(true);
    try {
      await handleFetch(`/escalations/${req.escalation.escalation_id}/director-review`, {
        method: 'POST',
        body: JSON.stringify({
          action: actionType,
          director_comment: rejectionReason
        }),
        headers: { 'Content-Type': 'application/json' }
      });
      
      setRejectionReason('');
      await fetchInboxData();
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleFinalClearance = async (action = 'approve') => {
    setActionLoading(true);
    try {
      await handleFetch(`/requests/${selectedReqId}/pm-final`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, rejection_reason: action === 'reject' ? rejectionReason : null })
      });
      if (action === 'reject') {
        setShowRejectInput(false);
        setRejectionReason('');
      }
      await fetchInboxData();
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleScheduleMeeting = async () => {
    if (!meetingDate) return alert('Please fill in the date.');
    setActionLoading(true);
    try {
      await handleFetch('/notifications/schedule-meeting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          request_id: selectedReqId,
          meeting_date: meetingDate,
          meeting_time: meetingTime,
          location: meetingLocation,
          notes: meetingNotes
        })
      });
      setMeetingSuccess(true);
      setShowMeetingForm(false);
      setMeetingDate(''); setMeetingTime(''); setMeetingLocation(''); setMeetingNotes('');
      // Immediately refresh meeting status so Grant button unlocks
      const statusRes = await handleFetch(`/notifications/meeting-status/${selectedReqId}`);
      setMeetingScheduled(statusRes.scheduled);
      setMeetingInfo(statusRes.meeting);
      setTimeout(() => setMeetingSuccess(false), 4000);
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading && requests.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="w-11 h-11 border-[3px] border-gray-200 border-t-[#BF9650] rounded-full animate-spin" />
      </div>
    );
  }

  const selectedReq = requests.find(r => r.req_id === selectedReqId);
  const isArchive = activeTab === 'history';

  return (
    <>
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="sb-head">
          <div className="sb-section">
            <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
            {isArchive ? 'Archive' : 'Pending Approval'}
            <span className="sb-count">{requests.length}</span>
          </div>
        </div>
        
        <div className="sb-list">
          {requests.length === 0 ? (
            <div className="text-[11px] text-center text-[var(--dash-ink3)] mt-4">No requests found.</div>
          ) : (
            requests.map(req => {
              const isSelected = req.req_id === selectedReqId;
              return (
                <div 
                  key={req.req_id}
                  onClick={() => { setSelectedReqId(req.req_id); setShowRejectInput(false); }}
                  className={`req-card ${isSelected ? 'active' : ''}`}
                >
                  <div className="rc-top">
                    <div className={`rc-badge ${isArchive ? '' : 'pending'}`}>
                      {isArchive ? 'ARCHIVED' : 'NEW'}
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
            <div className="detail-hero">
              <div className="dh-top">
                <div className="dh-breadcrumb">
                  <span>Dashboard</span> <span className="sep">/</span> 
                  {isArchive ? 'History' : 'Inbox'} <span className="sep">/</span> 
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
                  <div className="dh-meta-label">CEO Name</div>
                  <div className="dh-meta-val">{selectedReq.ceo_name}</div>
                </div>
                <div className="dh-meta-item">
                  <div className="dh-meta-label">Trainees</div>
                  <div className="dh-meta-val">{selectedReq.trainee_count}</div>
                </div>
              </div>
            </div>

            <div className="flex flex-1 overflow-hidden">
              {/* Left Main Area */}
              <div className="detail-body flex-1 overflow-y-auto pr-6">
                <div className="info-grid">
                  <div className="info-card">
                    <div className="ic-label">Proposed Duration</div>
                    <div className="ic-val">{selectedReq.training_duration}</div>
                  </div>
                  <div className="info-card">
                    <div className="ic-label">Proposed Start Date</div>
                    <div className="ic-val">{selectedReq.proposed_training_date ? new Date(selectedReq.proposed_training_date).toLocaleDateString() : 'N/A'}</div>
                  </div>
                  <div className="info-card">
                    <div className="ic-label">Proposed End Date</div>
                    <div className="ic-val">
                      {selectedReq.proposed_end_date ? new Date(selectedReq.proposed_end_date).toLocaleDateString() : 'N/A'}
                      {selectedReq.proposed_end_time ? ` at ${selectedReq.proposed_end_time}` : ''}
                    </div>
                  </div>
                  <div className="info-card">
                    <div className="ic-label">Training Location</div>
                    <div className="ic-val">{selectedReq.training_place || 'Not specified'}</div>
                  </div>
                  <div className="info-card">
                    <div className="ic-label">Tea Break Responsibility</div>
                    <div className="ic-val">{selectedReq.tea_break === 'ssig' ? 'Provided by SSIG' : selectedReq.tea_break === 'client' ? 'Managed by Your Team' : 'Not specified'}</div>
                  </div>
                </div>

                <div>
                  <div className="section-label">Core Objectives</div>
                  <div className="detail-box">
                    {selectedReq.training_goal}
                  </div>
                </div>

                <div>
                  <div className="section-label">Specific Topics</div>
                  <div className="detail-box">
                    {selectedReq.expected_information}
                  </div>
                </div>

                {/* Rejection reason banner — shown in archive when request was rejected */}
                {selectedReq.rejection_reason && (
                  <div className="mb-4 p-4 bg-red-900/10 border border-red-500/30 rounded">
                    <div className="text-[11px] font-bold text-red-400 uppercase tracking-wider mb-1">Rejection Reason</div>
                    <div className="text-[13px] text-red-300 leading-relaxed">{selectedReq.rejection_reason}</div>
                    {selectedReq.agreement_documents?.status === 'rejected' && (
                      <div className="text-[11px] text-red-400/70 mt-1 italic">— Rejected by Client</div>
                    )}
                  </div>
                )}

                <div className="mb-6">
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

                {/* ACTION HUB */}
                {activeTab === 'inbox' ? (
                  <div className="status-card mt-6">
                    <div className="sc-top">
                      <div className="sc-dot"></div>
                      <div className="sc-title">Director Decision Required</div>
                    </div>
                    <div className="sc-body mb-5">
                      Please review the initial requirements and approve to move it to the assignment phase, or reject if it does not meet criteria.
                    </div>
                    
                    {showRejectInput ? (
                      <div className="mb-5">
                        <div className="ic-label text-[var(--dash-red)]">Rejection Reason</div>
                        <textarea 
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          placeholder="Provide a reason for rejecting this request..."
                          className="w-full bg-[var(--dash-surface2)] border border-[var(--dash-border)] text-[var(--dash-ink)] p-4 text-[13px] outline-none focus:border-[var(--dash-red)] min-h-[100px]"
                        />
                        <div className="action-row mt-4">
                          <button 
                            onClick={() => setShowRejectInput(false)}
                            className="dash-btn btn-outline flex-1"
                          >
                            Cancel
                          </button>
                          <button 
                            onClick={() => handleAction('reject')}
                            disabled={actionLoading || !rejectionReason.trim()}
                            className="dash-btn btn-danger flex-1"
                          >
                            {actionLoading ? 'Processing...' : 'Confirm Rejection'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-4">
                        <button 
                          onClick={() => handleAction('approve')}
                          disabled={actionLoading}
                          className="dash-btn btn-gold flex-1"
                        >
                          {actionLoading ? 'Processing...' : 'Approve Request'}
                        </button>
                        <button 
                          onClick={() => setShowRejectInput(true)}
                          className="dash-btn btn-danger flex-1"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ) : activeTab === 'director_escalations' && selectedReq.escalation ? (
                  <div className="status-card mt-6 border border-[var(--dash-red)] bg-[#fff5f5] dark:bg-[#2a1111]">
                    <div className="sc-top">
                      <div className="w-2 h-2 rounded-full bg-[var(--dash-red)] mr-2"></div>
                      <div className="sc-title text-[var(--dash-red)]">Escalation Review</div>
                    </div>
                    <div className="sc-body mb-5">
                      <p className="mb-2"><strong>Staff Reason:</strong> {selectedReq.escalation.reason}</p>
                      <p className="mb-4"><strong>PM Comment:</strong> {selectedReq.escalation.pm_comment}</p>
                      <p>The PM has escalated this rejection to you. You can either approve the rejection (terminating the request) or decline the rejection and return it to staff for further negotiation.</p>
                    </div>

                    <div className="mb-5">
                      <div className="ic-label">Director Comment / Final Decision</div>
                      <textarea 
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        placeholder="Provide your comment or final decision reason..."
                        className="w-full bg-[var(--dash-surface2)] border border-[var(--dash-border)] text-[var(--dash-ink)] p-4 text-[13px] outline-none focus:border-[var(--dash-red)] min-h-[100px]"
                      />
                    </div>
                    <div className="action-row mt-4">
                      <button 
                        onClick={() => handleEscalationAction('approve')}
                        disabled={actionLoading || !rejectionReason}
                        className="dash-btn btn-danger flex-1"
                      >
                        {actionLoading ? '...' : 'Approve Rejection (Terminate)'}
                      </button>
                      <button 
                        onClick={() => handleEscalationAction('decline')}
                        disabled={actionLoading || !rejectionReason}
                        className="dash-btn btn-gold flex-1"
                      >
                        {actionLoading ? '...' : 'Decline (Return to Staff)'}
                      </button>
                    </div>
                  </div>
                ) : activeTab === 'director_active' && selectedReq.request_approvals?.[0]?.step === 'program_manager_final_approval' && selectedReq.request_approvals?.[0]?.status === 'pending' ? (
                  <div className="status-card mt-6">
                    <div className="sc-top">
                      <div className="sc-dot"></div>
                      <div className="sc-title">Final Clearance Required</div>
                    </div>
                    <div className="sc-body mb-5">
                      The staff has submitted the final draft agreement. Review the details and grant final clearance to send it to the client for final acceptance, or reject it.
                    </div>

                    {selectedReq.request_approvals?.[0]?.comments && (
                      <div className="mb-5 p-4 rounded bg-blue-900/10 border border-blue-500/20 text-blue-100">
                        <div className="text-[11px] font-bold text-blue-400 uppercase tracking-wider mb-2">Message from Staff</div>
                        <div className="text-[13px] leading-relaxed italic">"{selectedReq.request_approvals[0].comments}"</div>
                      </div>
                    )}

                    {selectedReq.agreement_documents?.final_document_path && (
                      <div className="mb-5 p-4 rounded bg-[var(--dash-surface2)] border border-[var(--dash-border)]">
                        <DownloadAttachment 
                          requestId={selectedReq.req_id} 
                          attachmentPath={selectedReq.agreement_documents.final_document_path} 
                          label="Final Proposal Document from Staff"
                        />
                      </div>
                    )}

                    <div className="mb-4">
                      {meetingScheduled ? (
                        <div className="p-3 rounded border border-green-700 bg-green-900/20 text-green-400 text-[12px] flex items-start gap-2">
                          <span className="shrink-0">✅</span>
                          <div>
                            <div className="font-bold mb-0.5">Meeting has been scheduled</div>
                            {meetingInfo && <div className="opacity-80 leading-relaxed">{meetingInfo.message}</div>}
                          </div>
                        </div>
                      ) : (
                        <div className="p-3 rounded border border-blue-600 bg-blue-900/20 text-blue-400 text-[12px] flex items-start gap-2">
                          <span className="shrink-0">ℹ️</span>
                          <div>
                            <div className="font-bold mb-0.5">Meeting Optional</div>
                            <div className="opacity-80">You can optionally schedule a meeting with the client before granting final clearance.</div>
                          </div>
                        </div>
                      )}
                    </div>
                    
                    {showRejectInput ? (
                      <div className="mb-5">
                        <div className="ic-label text-[var(--dash-red)]">Rejection Reason</div>
                        <textarea
                          value={rejectionReason}
                          onChange={e => setRejectionReason(e.target.value)}
                          className="w-full bg-[var(--dash-surface2)] border border-[var(--dash-border)] text-[var(--dash-ink)] p-4 text-[13px] outline-none focus:border-[var(--dash-red)] min-h-[100px]"
                          placeholder="Reason for declining final clearance..."
                        />
                        <div className="action-row mt-4">
                          <button
                            onClick={() => setShowRejectInput(false)}
                            className="dash-btn btn-outline flex-1"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleFinalClearance('reject')}
                            disabled={actionLoading || !rejectionReason.trim()}
                            className="dash-btn btn-danger flex-1"
                          >
                            {actionLoading ? '...' : 'Confirm Rejection'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-4">
                        <button 
                          onClick={() => setShowRejectInput(true)}
                          className="dash-btn btn-outline flex-1 text-[var(--dash-red)] border-[var(--dash-redbg)] hover:bg-[var(--dash-redbg)]"
                        >
                          Decline
                        </button>
                        <button 
                          onClick={() => handleFinalClearance('approve')}
                          disabled={actionLoading}
                          className="dash-btn flex-1 btn-gold"
                        >
                          {actionLoading ? 'Processing...' : 'Grant Final Clearance'}
                        </button>
                      </div>
                    )}
                  </div>
                ) : null}

                {/* Meeting / Message Sender — visible only after client approves the final document */}
                {selectedReqId && selectedReq?.agreement_documents?.client_confirmed && (
                  <div className="status-card mt-4" style={{ borderColor: 'var(--dash-gold)', borderLeftWidth: '3px' }}>
                    <div className="sc-top">
                      <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" className="text-[var(--dash-gold)] mr-2 shrink-0"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
                      <div className="sc-title text-[var(--dash-gold)]">Send Message or Schedule Meeting</div>
                    </div>

                    {meetingSuccess && (
                      <div className="mb-4 p-3 bg-green-900/30 border border-green-700 text-green-400 text-[12px] rounded">
                        ✅ Meeting invitation sent to the client successfully!
                      </div>
                    )}

                    {showMeetingForm ? (
                      <div className="space-y-3 mt-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <div className="ic-label">Date (Optional)</div>
                            <input
                              type="date"
                              value={meetingDate}
                              onChange={e => setMeetingDate(e.target.value)}
                              className="w-full bg-[var(--dash-surface2)] border border-[var(--dash-border)] text-[var(--dash-ink)] p-3 text-[13px] outline-none focus:border-[var(--dash-gold)]"
                            />
                          </div>
                          <div>
                            <div className="ic-label">Time (Optional)</div>
                            <input
                              type="time"
                              value={meetingTime}
                              onChange={e => setMeetingTime(e.target.value)}
                              className="w-full bg-[var(--dash-surface2)] border border-[var(--dash-border)] text-[var(--dash-ink)] p-3 text-[13px] outline-none focus:border-[var(--dash-gold)]"
                            />
                          </div>
                        </div>
                        <div>
                          <div className="ic-label">Location / Venue</div>
                          <input
                            type="text"
                            value={meetingLocation}
                            onChange={e => setMeetingLocation(e.target.value)}
                            placeholder="e.g. Conference Room A, Head Office"
                            className="w-full bg-[var(--dash-surface2)] border border-[var(--dash-border)] text-[var(--dash-ink)] p-3 text-[13px] outline-none focus:border-[var(--dash-gold)]"
                          />
                        </div>
                        <div>
                          <div className="ic-label">Message / Notes</div>
                          <textarea
                            value={meetingNotes}
                            onChange={e => setMeetingNotes(e.target.value)}
                            placeholder="Message content or additional meeting instructions..."
                            rows={2}
                            className="w-full bg-[var(--dash-surface2)] border border-[var(--dash-border)] text-[var(--dash-ink)] p-3 text-[13px] outline-none focus:border-[var(--dash-gold)] resize-none"
                          />
                        </div>
                        <div className="action-row mt-3">
                          <button onClick={() => setShowMeetingForm(false)} className="dash-btn btn-outline flex-1">Cancel</button>
                          <button
                            onClick={handleScheduleMeeting}
                            disabled={actionLoading || (!meetingDate && !meetingNotes)}
                            className="dash-btn btn-gold flex-1"
                          >
                            {actionLoading ? 'Sending...' : (meetingDate ? 'Send Invitation' : 'Send Message')}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setShowMeetingForm(true)}
                        className="dash-btn btn-outline w-full mt-3 text-[var(--dash-gold)] border-[var(--dash-gold)] hover:bg-[var(--dash-gold)] hover:text-black"
                      >
                        ✉️ Send Message / 📅 Schedule Meeting
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Right Sidebar: Stepper */}
              {/* <div className="w-[300px] shrink-0 border-l border-[var(--dash-border)]">
                <VerticalStepper 
                  request={selectedReq}
                  currentApproval={selectedReq.request_approvals?.[0]}
                  milestones={milestones}
                />
              </div> */}
            </div>
          </>
        )}
      </main>
    </>
  );
}
