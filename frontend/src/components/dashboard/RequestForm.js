import React, { useState, useEffect, useRef } from 'react';
import { handleFetch } from '@/lib/api';

// Same static catalog used on the landing page — for pre-filling
const STATIC_PROGRAMS = [
  { id: 1, field: 'GIS', title: 'Advanced GIS & Land Use Mapping', goal: 'Training in Geographic Information Systems for structural planning, data analysis, and city infrastructure tracking.', standard_duration: '5 Days' },
  { id: 2, field: 'Remote Sensing', title: 'Remote Sensing Data Processing', goal: 'Satellite image analysis for agricultural evaluation, environmental changes, and disaster risk assessment.', standard_duration: '5 Days' },
  { id: 3, field: 'GNSS', title: 'GNSS Data Collection & Processing', goal: 'Technical usage of Global Navigation Satellite Systems and CORS networks for high-precision land surveying.', standard_duration: '5 Days' },
  { id: 4, field: 'Photogrammetry', title: 'Drone & Aerial Photogrammetry', goal: 'End-to-end UAV flight planning, aerial data capture, and 3D point cloud generation for topographic surveys.', standard_duration: '5 Days' },
  { id: 5, field: 'Space Technology', title: 'Space Technology & Earth Observation', goal: 'Introduction to satellite systems, orbital mechanics, and practical earth observation applications for government agencies.', standard_duration: '5 Days' },
  { id: 6, field: 'Surveying', title: 'Digital Land Surveying & Cadastral Mapping', goal: 'Modern total station operations, field data collection, and digital cadastral system integration for land administration.', standard_duration: '5 Days' },
];

export default function RequestForm({ onFormSuccess, prefilledProgramId }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [prefilledProgram, setPrefilledProgram] = useState(null);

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

  // Pre-fill form when coming from a Quick Apply click
  useEffect(() => {
    if (!prefilledProgramId) return;
    const id = parseInt(prefilledProgramId, 10);
    const found = STATIC_PROGRAMS.find(p => p.id === id);
    if (found) {
      setPrefilledProgram(found);
      setFormData(prev => ({
        ...prev,
        training_field: found.title,
        training_duration: found.standard_duration,
        training_goal: found.goal,
      }));
    }
  }, [prefilledProgramId]);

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
      setSuccessMsg("Your training request has been submitted successfully. We will review and contact you shortly.");
      setFormData({
        organization_name: '', ceo_name: '', training_field: '', training_duration: '',
        trainee_count: '', training_goal: '', expected_information: '', proposed_training_date: '', attachment: null
      });
      setPrefilledProgram(null);
      if (onFormSuccess) onFormSuccess();
      setTimeout(() => setSuccessMsg(null), 6000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Shared input class (luxury white style)
  const inputClass = "w-full bg-white border border-gray-200 text-[#0f172a] px-5 py-4 text-sm outline-none focus:border-[#0f172a] transition-colors placeholder-gray-300 font-sans";
  const labelClass = "block text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-2";

  return (
    <div className="min-h-full w-full bg-[#f8f9fa] font-sans text-[#0f172a]">

      {/* ── Page Header ── */}
      <div className="border-b border-gray-200 bg-white px-10 py-8">
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[3px] mb-2">Client Portal</p>
        <h1 className="font-serif text-4xl text-[#0f172a] font-semibold leading-tight">
          Submit a Training Request
        </h1>
        <p className="text-gray-400 font-light mt-2 text-sm">
          Complete the form below to initiate your program application.
        </p>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-12">

        {/* Quick Apply Banner */}
        {prefilledProgram && (
          <div className="mb-8 border border-[#0f172a]/10 bg-white px-6 py-5 flex items-start gap-5 shadow-sm">
            <div className="w-1 self-stretch bg-[#0f172a] shrink-0" />
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-1">Quick Apply — Selected Program</p>
              <p className="text-[#0f172a] font-serif text-xl font-semibold">{prefilledProgram.title}</p>
              <p className="text-gray-400 text-sm font-light mt-1">Key fields have been pre-filled from the catalog. You may edit them freely.</p>
            </div>
          </div>
        )}

        {/* Success Message */}
        {successMsg && (
          <div className="mb-8 border border-green-200 bg-green-50 px-6 py-5 flex items-start gap-4">
            <svg className="w-5 h-5 text-green-600 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <p className="text-green-700 text-sm font-medium">{successMsg}</p>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-8 border border-red-200 bg-red-50 px-6 py-5">
            <p className="text-red-600 text-sm font-medium">{error}</p>
          </div>
        )}

        {/* ── Form ── */}
        <form onSubmit={handleSubmit} className="space-y-0">

          {/* Section 1: Organization */}
          <div className="bg-white border border-gray-200 p-8 mb-6">
            <h2 className="font-serif text-xl text-[#0f172a] font-semibold mb-6 pb-4 border-b border-gray-100">
              1. Organization Details
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className={labelClass}>Organization / Company Name</label>
                <input
                  required
                  name="organization_name"
                  value={formData.organization_name}
                  onChange={handleInputChange}
                  type="text"
                  className={inputClass}
                  placeholder="e.g. Ethiopian Mapping Agency"
                />
              </div>
              <div>
                <label className={labelClass}>CEO / Director Name</label>
                <input
                  required
                  name="ceo_name"
                  value={formData.ceo_name}
                  onChange={handleInputChange}
                  type="text"
                  className={inputClass}
                  placeholder="e.g. Dr. Abebe Girma"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Program */}
          <div className="bg-white border border-gray-200 p-8 mb-6">
            <h2 className="font-serif text-xl text-[#0f172a] font-semibold mb-6 pb-4 border-b border-gray-100">
              2. Training Program
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className={labelClass}>Training Field / Program Title</label>
                <input
                  required
                  name="training_field"
                  value={formData.training_field}
                  onChange={handleInputChange}
                  type="text"
                  className={inputClass}
                  placeholder="e.g. Advanced GIS & Land Use Mapping"
                />
              </div>
              <div>
                <label className={labelClass}>Requested Duration</label>
                <input
                  required
                  name="training_duration"
                  value={formData.training_duration}
                  onChange={handleInputChange}
                  type="text"
                  className={inputClass}
                  placeholder="e.g. 5 Days"
                />
              </div>
              <div>
                <label className={labelClass}>Number of Trainees</label>
                <input
                  required
                  name="trainee_count"
                  value={formData.trainee_count}
                  onChange={handleInputChange}
                  type="number"
                  min="1"
                  className={inputClass}
                  placeholder="e.g. 20"
                />
              </div>
              <div>
                <label className={labelClass}>Proposed Start Date</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="date"
                    name="proposed_training_date"
                    value={formData.proposed_training_date}
                    onChange={handleInputChange}
                    className={inputClass}
                    id="start-date-input"
                    style={{ colorScheme: 'light', color: '#0f172a', paddingRight: '48px' }}
                  />
                  <button
                    type="button"
                    onClick={() => document.getElementById('start-date-input').showPicker()}
                    style={{
                      position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                      background: 'none', border: 'none', cursor: 'pointer', color: '#475569', padding: '4px',
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}
                    title="Pick a date"
                  >
                    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                      <line x1="16" y1="2" x2="16" y2="6"/>
                      <line x1="8" y1="2" x2="8" y2="6"/>
                      <line x1="3" y1="10" x2="21" y2="10"/>
                    </svg>
                  </button>
                </div>
              </div>
              <div>
                <label className={labelClass}>Training Proposal Document <span className="normal-case text-gray-300">(Optional)</span></label>
                <div className="relative border border-dashed border-gray-200 bg-[#f8f9fa] hover:border-[#0f172a] transition-colors cursor-pointer">
                  <input
                    type="file"
                    name="attachment"
                    accept=".pdf,.doc,.docx"
                    onChange={handleInputChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="flex items-center gap-3 px-5 py-4">
                    <svg className="w-4 h-4 text-gray-300 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                    </svg>
                    <p className="text-sm text-gray-400">
                      {formData.attachment ? (
                        <span className="text-[#0f172a] font-medium">{formData.attachment.name}</span>
                      ) : 'Click to attach PDF or DOCX'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Goals */}
          <div className="bg-white border border-gray-200 p-8 mb-8">
            <h2 className="font-serif text-xl text-[#0f172a] font-semibold mb-6 pb-4 border-b border-gray-100">
              3. Training Objectives
            </h2>
            <div className="space-y-6">
              <div>
                <label className={labelClass}>Reason for Training / Goal</label>
                <textarea
                  required
                  name="training_goal"
                  value={formData.training_goal}
                  onChange={handleInputChange}
                  className={`${inputClass} min-h-[110px] resize-y`}
                  placeholder="Why does your organization need this training? What problem are you solving?"
                />
              </div>
              <div>
                <label className={labelClass}>Specific Topics & Expected Outcomes</label>
                <textarea
                  required
                  name="expected_information"
                  value={formData.expected_information}
                  onChange={handleInputChange}
                  className={`${inputClass} min-h-[110px] resize-y`}
                  placeholder="What specific skills, tools, or knowledge should participants gain from this program?"
                />
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#0f172a] text-white py-5 text-xs font-bold uppercase tracking-[2px] hover:bg-[#1e293b] transition-colors duration-300 disabled:opacity-60 flex items-center justify-center gap-3"
          >
            {submitting ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Submitting Request...
              </>
            ) : (
              'Submit Training Request  →'
            )}
          </button>

        </form>
      </div>

      <style>{`
        input[type="date"]::-webkit-calendar-picker-indicator {
          opacity: 0;
          position: absolute;
          width: 100%;
          height: 100%;
          top: 0;
          left: 0;
          cursor: pointer;
        }
        input[type="date"] {
          color-scheme: light;
          position: relative;
        }
      `}</style>
    </div>
  );
}
