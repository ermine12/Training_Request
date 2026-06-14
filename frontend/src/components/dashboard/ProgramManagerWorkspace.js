import React, { useState, useEffect } from 'react';
import { handleFetch } from '@/lib/api';
import VerticalStepper from './VerticalStepper';
import DownloadAttachment from './DownloadAttachment';

export default function ProgramManagerWorkspace({ user, activeTab = 'pm_assign' }) {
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
  const [meetingDate, setMeetingDate] = useState('');
  const [meetingTime, setMeetingTime] = useState('');
  const [meetingLocation, setMeetingLocation] = useState('');
  const [meetingNotes, setMeetingNotes] = useState('');
  const [showMeetingForm, setShowMeetingForm] = useState(false);
  const [meetingSuccess, setMeetingSuccess] = useState(false);
  const [meetingScheduled, setMeetingScheduled] = useState(false);
  const [meetingInfo, setMeetingInfo] = useState(null);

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
      await fetchWorkspaceData();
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
      <>
        {/* SIDEBAR: Escalation List */}
        <aside className="sidebar">
          <div className="sb-head">
            <div className="sb-section">
              <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
              Pending Escalations
              <span className="sb-count">{escalations.length}</span>
            </div>
          </div>
          
          <div className="sb-list">
            {escalations.length === 0 ? (
              <div className="text-[11px] text-center text-[var(--dash-ink3)] mt-4">No pending escalations. ✓</div>
            ) : (
              escalations.map(esc => (
                <div
                  key={esc.escalation_id}
                  onClick={() => setSelectedEscalation(esc)}
                  className={`req-card ${selectedEscalation?.escalation_id === esc.escalation_id ? 'active' : ''}`}
                >
                  <div className="rc-top">
                    <div className="rc-badge bg-[var(--dash-redbg)] text-[var(--dash-red)] border-[var(--dash-red)]">
                      ESCALATION
                    </div>
                  </div>
                  <div className="rc-title">{esc.training_requests?.training_field}</div>
                  <div className="rc-org">Initiated by: {esc.users?.first_name} {esc.users?.last_name}</div>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* MAIN: Escalation Detail */}
        <main className="dash-main">
          {!selectedEscalation ? (
            <div className="flex flex-1 h-full items-center justify-center text-[var(--dash-ink3)]">
              Select an escalation to review
            </div>
          ) : (
            <>
              <div className="detail-hero">
                <div className="dh-top">
                  <div className="dh-breadcrumb">
                    <span>Dashboard</span> <span className="sep">/</span> 
                    Escalations <span className="sep">/</span> 
                    Review
                  </div>
                </div>
                <div className="dh-title mb-6">{selectedEscalation.training_requests?.training_field}</div>
                <div className="dh-meta">
                  <div className="dh-meta-item">
                    <div className="dh-meta-label">Initiated by</div>
                    <div className="dh-meta-val gold">{selectedEscalation.users?.first_name} {selectedEscalation.users?.last_name}</div>
                  </div>
                </div>
              </div>

              <div className="detail-body">
                <div>
                  <div className="section-label">Staff Rejection Reason</div>
                  <div className="detail-box border-[var(--dash-red)] bg-[var(--dash-redbg)] text-[var(--dash-ink)]">
                    {selectedEscalation.reason}
                  </div>
                </div>

                <div className="status-card">
                  <div className="sc-top">
                    <div className="sc-title">Your Decision</div>
                  </div>
                  <div className="sc-body mb-5">
                    Review the staff's reasoning and either escalate this to the Director or return it to the staff for further negotiation.
                  </div>
                  
                  <div className="mb-5">
                    <div className="ic-label">PM Comment</div>
                    <textarea
                      value={pmComment}
                      onChange={e => setPmComment(e.target.value)}
                      className="w-full bg-[var(--dash-surface2)] border border-[var(--dash-border)] text-[var(--dash-ink)] p-4 text-[13px] outline-none focus:border-[var(--dash-gold)] min-h-[120px]"
                      placeholder="Add your comment before deciding..."
                    />
                  </div>
                  <div className="action-row">
                    <button
                      onClick={() => handleEscalationAction('escalate')}
                      disabled={actionLoading || !pmComment.trim()}
                      className="dash-btn btn-danger flex-1"
                    >
                      {actionLoading ? '...' : 'Escalate to Director'}
                    </button>
                    <button
                      onClick={() => handleEscalationAction('return')}
                      disabled={actionLoading || !pmComment.trim()}
                      className="dash-btn btn-outline flex-1"
                    >
                      {actionLoading ? '...' : 'Return to Staff'}
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </main>
      </>
    );
  }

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
                    <div className="rc-badge pending">NEW</div>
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
                  <div className="info-card" style={{ gridColumn: 'span 2' }}>
                    <div className="ic-label">Proposed End Date & Time</div>
                    <div className="ic-val">
                      {selectedReq.proposed_end_date ? new Date(selectedReq.proposed_end_date).toLocaleDateString() : 'N/A'}
                      {selectedReq.proposed_end_time ? ` at ${selectedReq.proposed_end_time}` : ''}
                    </div>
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

                <div className="mb-6">
                  <DownloadAttachment 
                    requestId={selectedReq.req_id} 
                    attachmentPath={selectedReq.attachment_path} 
                    label="Client Proposal Document"
                  />
                </div>

                {/* ACTION HUB based on tab */}
                {activeTab === 'pm_assign' && (
                  <div className="status-card">
                    <div className="sc-top">
                      <div className="sc-dot"></div>
                      <div className="sc-title">Initial Review & Staff Assignment</div>
                    </div>
                    <div className="sc-body mb-5">
                      Assign this request to a staff member to handle client negotiations, or reject it.
                    </div>

                    {showRejectInput ? (
                      <div className="mb-5">
                        <div className="ic-label text-[var(--dash-red)]">Rejection Reason</div>
                        <textarea
                          value={rejectionReason}
                          onChange={e => setRejectionReason(e.target.value)}
                          className="w-full bg-[var(--dash-surface2)] border border-[var(--dash-border)] text-[var(--dash-ink)] p-4 text-[13px] outline-none focus:border-[var(--dash-red)] min-h-[100px]"
                          placeholder="Reason for rejection..."
                        />
                        <div className="action-row mt-4">
                          <button
                            onClick={() => setShowRejectInput(false)}
                            className="dash-btn btn-outline flex-1"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleApproveReject('reject')}
                            disabled={actionLoading || !rejectionReason.trim()}
                            className="dash-btn btn-danger flex-1"
                          >
                            {actionLoading ? '...' : 'Confirm Rejection'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-end gap-5">
                        <div className="flex-1">
                          <label className="ic-label">Select Staff</label>
                          <select 
                            value={selectedStaff}
                            onChange={(e) => setSelectedStaff(e.target.value)}
                            className="w-full appearance-none bg-[var(--dash-surface2)] border border-[var(--dash-border)] text-[var(--dash-ink)] p-3 text-[13px] outline-none focus:border-[var(--dash-gold)]"
                          >
                            <option value="">-- Choose available staff --</option>
                            {staffMembers.map(staff => (
                              <option key={staff.user_id} value={staff.user_id}>{staff.first_name} {staff.last_name} ({staff.email})</option>
                            ))}
                          </select>
                        </div>
                        
                        <div className="flex gap-2">
                          <button 
                            onClick={handleAssignStaff}
                            disabled={actionLoading}
                            className="dash-btn btn-gold px-6"
                          >
                            {actionLoading ? '...' : 'Assign Staff'}
                          </button>
                          <button
                            onClick={() => setShowRejectInput(true)}
                            className="dash-btn btn-danger px-6"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'pm_active' && (
                  <div className="status-card">
                    <div className="sc-top">
                      <div className="sc-title">Negotiation Active</div>
                    </div>
                    <div className="sc-body mb-6">
                      This request is currently being negotiated between the assigned staff and the client.
                    </div>
                  </div>
                )}

                {/* Meeting Scheduler — visible on assign, active, and final tabs */}
                {(activeTab === 'pm_assign' || activeTab === 'pm_active' || activeTab === 'pm_final') && selectedReqId && (
                  <div className="status-card mt-4" style={{ borderColor: 'var(--dash-gold)', borderLeftWidth: '3px' }}>
                    <div className="sc-top">
                      <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" className="text-[var(--dash-gold)] mr-2 shrink-0"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
                      <div className="sc-title text-[var(--dash-gold)]">Schedule Meeting with Client</div>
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
                            <div className="ic-label">Date *</div>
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
                          <div className="ic-label">Additional Notes</div>
                          <textarea
                            value={meetingNotes}
                            onChange={e => setMeetingNotes(e.target.value)}
                            placeholder="Any additional instructions for the client..."
                            rows={2}
                            className="w-full bg-[var(--dash-surface2)] border border-[var(--dash-border)] text-[var(--dash-ink)] p-3 text-[13px] outline-none focus:border-[var(--dash-gold)] resize-none"
                          />
                        </div>
                        <div className="action-row">
                          <button onClick={() => setShowMeetingForm(false)} className="dash-btn btn-outline flex-1">Cancel</button>
                          <button
                            onClick={handleScheduleMeeting}
                            disabled={actionLoading || !meetingDate}
                            className="dash-btn btn-gold flex-1"
                          >
                            {actionLoading ? 'Sending...' : 'Send Invitation'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setShowMeetingForm(true)}
                        className="dash-btn btn-outline w-full mt-3 text-[var(--dash-gold)] border-[var(--dash-gold)] hover:bg-[var(--dash-gold)] hover:text-black"
                      >
                        📅 Schedule Meeting
                      </button>
                    )}
                  </div>
                )}

                {activeTab === 'pm_final' && (
                  <div className="status-card">
                    <div className="sc-top">
                      <div className="sc-dot"></div>
                      <div className="sc-title">Final Clearance Required</div>
                    </div>
                    <div className="sc-body mb-5">
                      Both the Client and Staff have signed the draft agreement. Review the details and grant final clearance to finalize the program, or reject it.
                    </div>

                    {selectedReq.request_approvals?.[0]?.comments && (
                      <div className="mb-5 p-4 rounded bg-blue-900/10 border border-blue-500/20 text-blue-100">
                        <div className="text-[11px] font-bold text-blue-400 uppercase tracking-wider mb-2">Message from Staff</div>
                        <div className="text-[13px] leading-relaxed italic">"{selectedReq.request_approvals[0].comments}"</div>
                      </div>
                    )}

                    {/* Meeting requirement banner */}
                    {meetingScheduled ? (
                      <div className="mb-4 p-3 rounded border border-green-700 bg-green-900/20 text-green-400 text-[12px] flex items-start gap-2">
                        <span className="shrink-0">✅</span>
                        <div>
                          <div className="font-bold mb-0.5">Meeting has been scheduled</div>
                          {meetingInfo && <div className="opacity-80 leading-relaxed">{meetingInfo.message}</div>}
                        </div>
                      </div>
                    ) : (
                      <div className="mb-4 p-3 rounded border border-amber-600 bg-amber-900/20 text-amber-400 text-[12px] flex items-start gap-2">
                        <span className="shrink-0">⚠️</span>
                        <div>
                          <div className="font-bold mb-0.5">Meeting Required</div>
                          <div className="opacity-80">You must schedule a meeting with the client before granting final clearance. Use the <strong>Schedule Meeting</strong> card below.</div>
                        </div>
                      </div>
                    )}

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
                          disabled={actionLoading || !meetingScheduled}
                          title={!meetingScheduled ? 'Schedule a meeting with the client first' : ''}
                          className={`dash-btn flex-1 ${meetingScheduled ? 'btn-gold' : 'opacity-40 cursor-not-allowed bg-gray-500 text-white border-gray-500'}`}
                        >
                          {actionLoading ? 'Processing...' : '🔒 Grant Final Clearance'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
                
                {activeTab === 'pm_escalations' && selectedEscalation && (
                  <div className="status-card mt-6 border border-[var(--dash-red)] bg-[#fff5f5] dark:bg-[#2a1111]">
                    <div className="sc-top">
                      <div className="w-2 h-2 rounded-full bg-[var(--dash-red)] mr-2"></div>
                      <div className="sc-title text-[var(--dash-red)]">Staff Rejection Escalation</div>
                    </div>
                    <div className="sc-body mb-5">
                      <p className="mb-4"><strong>Staff Reason:</strong> {selectedEscalation.reason}</p>
                      <p>The assigned staff wants to reject this request. Do you agree to escalate this to the Director, or do you want to instruct the staff to keep trying?</p>
                    </div>

                    <div className="mb-5">
                      <div className="ic-label">Your Comment (Sent to Director or Staff)</div>
                      <textarea 
                        value={pmComment}
                        onChange={(e) => setPmComment(e.target.value)}
                        placeholder="Provide your recommendation..."
                        className="w-full bg-[var(--dash-surface2)] border border-[var(--dash-border)] text-[var(--dash-ink)] p-4 text-[13px] outline-none focus:border-[var(--dash-red)] min-h-[100px]"
                      />
                    </div>

                    <div className="action-row">
                      <button 
                        onClick={() => handleEscalationAction('escalate')}
                        disabled={actionLoading || !pmComment}
                        className="dash-btn btn-danger flex-1"
                      >
                        {actionLoading ? 'Processing...' : 'Escalate to Director'}
                      </button>
                      <button 
                        onClick={() => handleEscalationAction('return')}
                        disabled={actionLoading || !pmComment}
                        className="dash-btn btn-gold flex-1"
                      >
                        {actionLoading ? 'Processing...' : 'Decline (Return to Staff)'}
                      </button>
                    </div>
                  </div>
                )}

              </div>
              
              {/* Right Sidebar: Stepper */}
              <div className="w-[300px] shrink-0 border-l border-[var(--dash-border)]">
                <VerticalStepper 
                  request={selectedReq}
                  currentApproval={selectedReq.request_approvals?.[0]}
                  milestones={milestones}
                />
              </div>
            </div>
          </>
        )}
      </main>
    </>
  );
}
