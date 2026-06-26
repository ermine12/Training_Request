import { useState, useEffect } from 'react';
import { handleFetch } from '@/lib/api';
import DownloadAttachment from './DownloadAttachment';

const GLASS = {
  background: 'rgba(255, 255, 255, 0.03)',
  backdropFilter: 'blur(10px)',
  WebkitBackdropFilter: 'blur(10px)',
  border: '1px solid rgba(255,255,255,0.06)',
  boxShadow: '0 4px 30px rgba(0,0,0,0.1)',
};

export default function RequestsView({ user }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    organization_name: '',
    ceo_name: '',
    training_field: '',
    training_duration: '',
    trainee_count: '',
    training_goal: '',
    expected_information: '',
    proposed_training_date: '',
    training_place: '',
    training_place_other: '',
    tea_break: '',
    attachment: null
  });

  const fetchRequests = async () => {
    setLoading(true);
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

  const handleInputChange = (e) => {
    const { name, value, files } = e.target;
    if (name === 'attachment') {
      setFormData(prev => ({ ...prev, attachment: files[0] }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const payload = new FormData();

    // Resolve training_place: if "Other", use the custom text
    const resolvedFormData = {
      ...formData,
      training_place: formData.training_place === 'Other'
        ? (formData.training_place_other || 'Other')
        : formData.training_place,
    };

    Object.keys(resolvedFormData).forEach(key => {
      if (key === 'training_place_other') return;
      if (resolvedFormData[key] !== null && resolvedFormData[key] !== '') {
        payload.append(key, resolvedFormData[key]);
      }
    });

    try {
      await handleFetch('/requests', {
        method: 'POST',
        body: payload
      });
      setSuccessMsg("Your request has been sent to the Director successfully!");
      setShowModal(false);
      setFormData({
        organization_name: '', ceo_name: '', training_field: '', training_duration: '',
        trainee_count: '', training_goal: '', expected_information: '',
        proposed_training_date: '', training_place: '', training_place_other: '', tea_break: '', attachment: null
      });
      fetchRequests(); // Refresh list
      
      // Hide success message after 5 seconds
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved': return '#4ade80';
      case 'rejected': return '#f87171';
      case 'in_progress': return '#60a5fa';
      default: return '#fbbf24'; // pending
    }
  };

  return (
    <div className="p-8 max-w-[1000px] mx-auto w-full">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-[24px] font-bold text-white">Training Requests</h2>
          <p className="text-[13px]" style={{ color: 'rgba(255,255,255,0.4)' }}>
            Manage and track your training applications.
          </p>
        </div>
        
        {user?.role === 'client' && (
          <button onClick={() => setShowModal(true)}
            className="px-5 py-2.5 rounded-xl text-[13px] font-bold text-white transition-all hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(232,114,74,0.3)]"
            style={{ background: 'linear-gradient(135deg, #e8724a 0%, #7a2020 100%)' }}>
            + New Request
          </button>
        )}
      </div>

      {successMsg && (
        <div className="mb-6 p-4 rounded-xl flex items-center gap-3 border border-[#4ade80]/30 animate-fade-in" 
             style={{ background: 'rgba(74, 222, 128, 0.1)', color: '#4ade80' }}>
          <div className="w-2 h-2 rounded-full bg-[#4ade80] shadow-[0_0_8px_currentColor]" />
          <p className="text-[14px] font-bold">{successMsg}</p>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-[3px] border-white/10 border-t-[#e8724a] rounded-full animate-spin" />
        </div>
      ) : requests.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 rounded-2xl" style={GLASS}>
          <svg width="48" height="48" fill="none" viewBox="0 0 24 24" stroke="rgba(255,255,255,0.1)" strokeWidth="1">
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <p className="mt-4 text-[13px] text-white/40">No training requests found.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const currentStep = req.request_approvals?.[0];
            const statusColor = getStatusColor(currentStep?.status);
            
            return (
              <div key={req.req_id} className="p-5 rounded-2xl flex flex-col transition-all hover:bg-white/[0.02]" style={GLASS}>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-[15px] font-bold text-white">{req.organization_name}</h3>
                    <p className="text-[12px] mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>
                      {req.training_field} • {req.trainee_count} Trainees • {req.training_duration}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full" style={{ background: `rgba(255,255,255,0.05)`, border: `1px solid ${statusColor}40` }}>
                      <div className="w-2 h-2 rounded-full shadow-[0_0_8px_currentColor]" style={{ background: statusColor, color: statusColor }} />
                      <span className="text-[11px] font-bold uppercase tracking-wider text-white">
                        {currentStep?.status || 'Pending'}
                      </span>
                    </div>
                    <p className="text-[10px] uppercase tracking-widest mt-2" style={{ color: 'rgba(255,255,255,0.3)' }}>
                      Step: {currentStep?.step?.replace(/_/g, ' ') || 'Initiated'}
                    </p>
                  </div>
                </div>
                {currentStep?.status === 'rejected' && req.rejection_reason && (
                  <div className="mt-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                    <p className="text-[11px] font-bold text-red-400 uppercase tracking-wider mb-1">Reason for Rejection</p>
                    <p className="text-[13px] text-red-200">{req.rejection_reason}</p>
                  </div>
                )}
                
                {req.attachment_path && (
                  <div className="mt-4 pt-4 border-t border-white/10">
                    <DownloadAttachment 
                      requestId={req.req_id} 
                      attachmentPath={req.attachment_path} 
                      label="Proposal Document"
                    />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* NEW REQUEST MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          
          <div className="relative w-full max-w-[600px] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]" 
               style={{ background: 'rgba(20, 15, 35, 0.95)', border: '1px solid rgba(255,255,255,0.1)' }}>
            
            <div className="p-6 border-b border-white/10 shrink-0">
              <h3 className="text-[20px] font-bold text-white">Submit Training Request</h3>
              <p className="text-[13px] text-white/50 mt-1">Fill out the details of your requested training program.</p>
            </div>

            <div className="p-6 overflow-y-auto" style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(232,114,74,0.4) transparent' }}>
              {error && (
                <div className="mb-6 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-[13px]">
                  {error}
                </div>
              )}

              <form id="requestForm" onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-bold text-white/60 uppercase tracking-wider">Company Name</label>
                    <input required name="organization_name" value={formData.organization_name} onChange={handleInputChange} className="glass-input" placeholder="Acme Corp" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-bold text-white/60 uppercase tracking-wider">CEO Name</label>
                    <input required maxLength="100" name="ceo_name" value={formData.ceo_name} onChange={handleInputChange} className="glass-input" placeholder="Jane Doe" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-bold text-white/60 uppercase tracking-wider">Training Field</label>
                    <input required name="training_field" value={formData.training_field} onChange={handleInputChange} className="glass-input" placeholder="e.g. Cyber Security, Management" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-[12px] font-bold text-white/60 uppercase tracking-wider">Duration</label>
                      <input required name="training_duration" value={formData.training_duration} onChange={handleInputChange} className="glass-input" placeholder="3 Days" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[12px] font-bold text-white/60 uppercase tracking-wider">Trainees</label>
                      <input required type="number" min="1" name="trainee_count" value={formData.trainee_count} onChange={handleInputChange} className="glass-input" placeholder="10" />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-bold text-white/60 uppercase tracking-wider">Proposed Date</label>
                    <input type="date" name="proposed_training_date" value={formData.proposed_training_date} onChange={handleInputChange} className="glass-input" style={{ colorScheme: 'dark' }} />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-bold text-white/60 uppercase tracking-wider">Training Place</label>
                    <select
                      required
                      name="training_place"
                      value={formData.training_place}
                      onChange={handleInputChange}
                      className="glass-input"
                    >
                      <option value="">— Select location —</option>
                      <option value="SSIG office">SSIG Office</option>
                      <option value="Addis Ababa">Addis Ababa</option>
                      <option value="Adama">Adama</option>
                      <option value="Other">Other</option>
                    </select>
                    {formData.training_place === 'Other' && (
                      <input
                        name="training_place_other"
                        value={formData.training_place_other}
                        onChange={handleInputChange}
                        type="text"
                        className="glass-input mt-2"
                        placeholder="Specify location"
                        required
                      />
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-bold text-white/60 uppercase tracking-wider">Tea Break Responsibility</label>
                    <div className="flex gap-6 py-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="tea_break"
                          value="SSIG"
                          checked={formData.tea_break === 'SSIG'}
                          onChange={handleInputChange}
                          className="w-4 h-4 accent-[#e8724a]"
                          required
                        />
                        <span className="text-sm text-white/80">Provided by SSIG</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="tea_break"
                          value="Them"
                          checked={formData.tea_break === 'Them'}
                          onChange={handleInputChange}
                          className="w-4 h-4 accent-[#e8724a]"
                        />
                        <span className="text-sm text-white/80">Managed by Your Team</span>
                      </label>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-bold text-white/60 uppercase tracking-wider">Training Proposal (PDF/DOCX)</label>
                    <input type="file" name="attachment" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx" onChange={handleInputChange} className="glass-input file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-[11px] file:font-bold file:bg-[#e8724a] file:text-white hover:file:bg-[#d8623a]" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-bold text-white/60 uppercase tracking-wider">Reason for Training</label>
                  <textarea required name="training_goal" value={formData.training_goal} onChange={handleInputChange} className="glass-input min-h-[80px] resize-y" placeholder="Why does your team need this training?" />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-bold text-white/60 uppercase tracking-wider">Specific Topics / Expected Information</label>
                  <textarea required name="expected_information" value={formData.expected_information} onChange={handleInputChange} className="glass-input min-h-[80px] resize-y" placeholder="What exactly do you want to learn?" />
                </div>
              </form>
            </div>

            <div className="p-6 border-t border-white/10 flex justify-end gap-3 shrink-0" style={{ background: 'rgba(0,0,0,0.2)' }}>
              <button onClick={() => setShowModal(false)} type="button" className="px-5 py-2.5 rounded-xl text-[13px] font-bold text-white/60 hover:text-white hover:bg-white/5 transition-all">
                Cancel
              </button>
              <button form="requestForm" type="submit" disabled={submitting}
                className="px-6 py-2.5 rounded-xl text-[13px] font-bold text-white transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:scale-100"
                style={{ background: 'linear-gradient(135deg, #e8724a 0%, #7a2020 100%)' }}>
                {submitting ? 'Submitting...' : 'Submit Request'}
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
