import React, { useState } from 'react';
import { handleFetch } from '@/lib/api';

export default function RequestForm({ onFormSuccess }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const [formData, setFormData] = useState({
    organization_name: '',
    ceo_name: '',
    training_field: '',
    training_duration: '',
    trainee_count: '',
    proposed_training_date: '',
    training_goal: '',
    expected_information: '',
    attachment: null
  });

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
    setSuccessMsg(null);

    const payload = new FormData();
    Object.keys(formData).forEach(key => {
      if (formData[key] !== null && formData[key] !== '') {
        payload.append(key, formData[key]);
      }
    });

    try {
      await handleFetch('/requests', {
        method: 'POST',
        body: payload
      });
      setSuccessMsg("Your request has been initialized successfully!");
      setFormData({
        organization_name: '', ceo_name: '', training_field: '', training_duration: '',
        trainee_count: '', training_goal: '', expected_information: '', proposed_training_date: '', attachment: null
      });
      
      // Optional callback to refresh a list or redirect if passed from parent
      if (onFormSuccess) onFormSuccess();
      
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col items-center flex-1 w-full px-5 py-10">
      
      <div className="text-center mb-10">
        <h1 className="text-[40px] font-black tracking-[-1px] text-white mb-2">Initialize Program</h1>
        <p className="text-[#8E8E93] text-[15px]">Submit your training requirements to begin the negotiation protocol.</p>
      </div>

      <div className="workspace-card rounded-[24px] p-10 w-full max-w-[750px]">
        
        {error && (
          <div className="mb-6 p-4 rounded-xl flex items-center gap-3 bg-red-500/10 border border-red-500/20 text-red-400">
            <p className="text-[14px] font-bold">{error}</p>
          </div>
        )}

        {successMsg && (
          <div className="mb-6 p-4 rounded-xl flex items-center gap-3 bg-[#E9ED2B]/10 border border-[#E9ED2B]/30 text-[#E9ED2B]">
            <div className="w-2 h-2 rounded-full bg-[#E9ED2B] shadow-[0_0_8px_currentColor]" />
            <p className="text-[14px] font-bold">{successMsg}</p>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-2 gap-6">
            
            {/* Company Block */}
            <div className="col-span-1">
              <label className="block text-[11px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Company Name</label>
              <input 
                required
                name="organization_name"
                value={formData.organization_name}
                onChange={handleInputChange}
                type="text" 
                className="w-full bg-[#111114] border border-white/10 text-white p-4 rounded-xl text-[14px] transition-all duration-200 outline-none focus:border-[#E9ED2B] focus:shadow-[0_0_0_1px_rgba(233,237,43,0.5)] placeholder-white/30" 
                placeholder="Acme Corp" 
              />
            </div>

            <div className="col-span-1">
              <label className="block text-[11px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">CEO Name</label>
              <input 
                required
                name="ceo_name"
                value={formData.ceo_name}
                onChange={handleInputChange}
                type="text" 
                className="w-full bg-[#111114] border border-white/10 text-white p-4 rounded-xl text-[14px] transition-all duration-200 outline-none focus:border-[#E9ED2B] focus:shadow-[0_0_0_1px_rgba(233,237,43,0.5)] placeholder-white/30" 
                placeholder="Jane Doe" 
              />
            </div>

            {/* Program Block */}
            <div className="col-span-2">
              <label className="block text-[11px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Training Field</label>
              <input 
                required
                name="training_field"
                value={formData.training_field}
                onChange={handleInputChange}
                type="text" 
                className="w-full bg-[#111114] border border-white/10 text-white p-4 rounded-xl text-[14px] transition-all duration-200 outline-none focus:border-[#E9ED2B] focus:shadow-[0_0_0_1px_rgba(233,237,43,0.5)] placeholder-white/30" 
                placeholder="e.g. Cyber Security, Management" 
              />
            </div>

            <div className="col-span-1">
              <label className="block text-[11px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Duration</label>
              <input 
                required
                name="training_duration"
                value={formData.training_duration}
                onChange={handleInputChange}
                type="text" 
                className="w-full bg-[#111114] border border-white/10 text-white p-4 rounded-xl text-[14px] transition-all duration-200 outline-none focus:border-[#E9ED2B] focus:shadow-[0_0_0_1px_rgba(233,237,43,0.5)] placeholder-white/30" 
                placeholder="e.g. 3 Days" 
              />
            </div>

            <div className="col-span-1">
              <label className="block text-[11px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Trainees</label>
              <input 
                required
                name="trainee_count"
                value={formData.trainee_count}
                onChange={handleInputChange}
                type="number" min="1"
                className="w-full bg-[#111114] border border-white/10 text-white p-4 rounded-xl text-[14px] transition-all duration-200 outline-none focus:border-[#E9ED2B] focus:shadow-[0_0_0_1px_rgba(233,237,43,0.5)] placeholder-white/30" 
                placeholder="10" 
              />
            </div>

            {/* Timeline & Files */}
            <div className="col-span-1">
              <label className="block text-[11px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Proposed Date</label>
              <input 
                type="date" 
                name="proposed_training_date"
                value={formData.proposed_training_date}
                onChange={handleInputChange}
                className="w-full bg-[#111114] border border-white/10 text-white p-4 rounded-xl text-[14px] transition-all duration-200 outline-none focus:border-[#E9ED2B] focus:shadow-[0_0_0_1px_rgba(233,237,43,0.5)] [color-scheme:dark]" 
              />
            </div>

            <div className="col-span-1">
              <label className="block text-[11px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Training Proposal (Optional)</label>
              <div className="relative border-2 border-dashed border-white/10 rounded-xl p-4 text-center bg-[#111114] transition-all duration-200 hover:border-[#E9ED2B] hover:bg-[#e9ed2b05]">
                <input 
                  type="file" 
                  name="attachment"
                  accept=".pdf,.doc,.docx"
                  onChange={handleInputChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <p className="text-[13px] font-semibold text-white mt-1">
                  {formData.attachment ? formData.attachment.name : 'Click or drop PDF/DOCX'}
                </p>
              </div>
            </div>

            {/* Deep Dive */}
            <div className="col-span-2">
              <label className="block text-[11px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Reason for Training</label>
              <textarea 
                required
                name="training_goal"
                value={formData.training_goal}
                onChange={handleInputChange}
                className="w-full bg-[#111114] border border-white/10 text-white p-4 rounded-xl text-[14px] transition-all duration-200 outline-none focus:border-[#E9ED2B] focus:shadow-[0_0_0_1px_rgba(233,237,43,0.5)] placeholder-white/30 min-h-[100px] resize-y" 
                placeholder="Why does your team need this training?"
              ></textarea>
            </div>

            <div className="col-span-2">
              <label className="block text-[11px] font-extrabold text-[#8E8E93] uppercase tracking-[1.5px] mb-2">Specific Topics / Expected Information</label>
              <textarea 
                required
                name="expected_information"
                value={formData.expected_information}
                onChange={handleInputChange}
                className="w-full bg-[#111114] border border-white/10 text-white p-4 rounded-xl text-[14px] transition-all duration-200 outline-none focus:border-[#E9ED2B] focus:shadow-[0_0_0_1px_rgba(233,237,43,0.5)] placeholder-white/30 min-h-[100px] resize-y" 
                placeholder="What exactly do you want to learn?"
              ></textarea>
            </div>

          </div>

          <button 
            type="submit" 
            disabled={submitting}
            className="w-full bg-[#E9ED2B] text-black p-[18px] rounded-xl border-none mt-8 text-[15px] font-extrabold transition-all duration-300 uppercase tracking-[1px] disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-0.5 hover:shadow-[0_10px_25px_rgba(233,237,43,0.2)]"
          >
            {submitting ? 'Initializing...' : 'Submit Request'}
          </button>
        </form>
      </div>

    </div>
  );
}
