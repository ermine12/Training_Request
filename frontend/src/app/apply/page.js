'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import PublicNav from '@/components/public/PublicNav';
import { handleFetch } from '@/lib/api';

const STATIC_PROGRAMS = [
  { id: 1, field: 'GIS', title: 'Advanced GIS & Land Use Mapping', goal: 'Training in Geographic Information Systems for structural planning, data analysis, and city infrastructure tracking.', standard_duration: '5 Days' },
  { id: 2, field: 'Remote Sensing', title: 'Remote Sensing Data Processing', goal: 'Satellite image analysis for agricultural evaluation, environmental changes, and disaster risk assessment.', standard_duration: '5 Days' },
  { id: 3, field: 'GNSS', title: 'GNSS Data Collection & Processing', goal: 'Technical usage of Global Navigation Satellite Systems and CORS networks for high-precision land surveying.', standard_duration: '5 Days' },
  { id: 4, field: 'Photogrammetry', title: 'Drone & Aerial Photogrammetry', goal: 'End-to-end UAV flight planning, aerial data capture, and 3D point cloud generation for topographic surveys.', standard_duration: '5 Days' },
  { id: 5, field: 'Space Technology', title: 'Space Technology & Earth Observation', goal: 'Introduction to satellite systems, orbital mechanics, and practical earth observation applications for government agencies.', standard_duration: '5 Days' },
  { id: 6, field: 'Surveying', title: 'Digital Land Surveying & Cadastral Mapping', goal: 'Modern total station operations, field data collection, and digital cadastral system integration for land administration.', standard_duration: '5 Days' },
];

function ApplyForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const programId = searchParams.get('program');

  const [prefilledProgram, setPrefilledProgram] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    organization_name: '',
    ceo_name: '',
    training_field: '',
    training_duration: '',
    trainee_count: '',
    proposed_training_date: '',
    proposed_end_date: '',
    training_goal: '',
    expected_information: '',
    attachment: null,
  });

  // Guard: redirect to login if not authenticated
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      const nextUrl = encodeURIComponent(`/apply${programId ? `?program=${programId}` : ''}`);
      router.push(`/login?next=${nextUrl}`);
      return;
    }
    // Guard: redirect non-clients to dashboard
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (payload.role && payload.role !== 'client') {
        router.push('/dashboard');
      }
    } catch {}
  }, []);

  // Pre-fill form from URL param
  useEffect(() => {
    if (!programId) return;
    const id = parseInt(programId, 10);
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
  }, [programId]);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: files ? files[0] : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const payload = new FormData();
    Object.keys(formData).forEach(key => {
      if (formData[key] !== null && formData[key] !== '') {
        payload.append(key, formData[key]);
      }
    });
    try {
      await handleFetch('/requests', { method: 'POST', body: payload });
      router.push('/my-requests?success=1');
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  const inputClass = "w-full bg-white border border-gray-200 text-[#0f172a] px-5 py-4 text-sm outline-none focus:border-[#0f172a] transition-colors placeholder-gray-300";
  const labelClass = "block text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-2";

  return (
    <div className="font-sans text-[#0f172a] bg-[#f8f9fa] min-h-screen">
      <PublicNav />

      {/* Page header */}
      <div className="pt-20">
        <div className="bg-white border-b border-gray-200 px-6 py-10">
          <div className="max-w-3xl mx-auto">
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-xs text-gray-400 uppercase tracking-[2px] font-bold mb-6">
              <Link href="/" className="hover:text-[#0f172a] transition-colors">Programs</Link>
              <span>→</span>
              <span className="text-[#0f172a]">Request Training</span>
            </div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[3px] mb-2">Application Form</p>
            <h1 className="font-serif text-4xl md:text-5xl text-[#0f172a] font-semibold leading-tight">
              Request a Training Program
            </h1>
            {prefilledProgram && (
              <div className="mt-5 flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-[#0f172a]" />
                <p className="text-sm text-gray-500 font-light">
                  Applying for: <span className="text-[#0f172a] font-semibold">{prefilledProgram.title}</span>
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Form */}
        <div className="max-w-3xl mx-auto px-6 py-12">

          {error && (
            <div className="mb-8 border border-red-200 bg-red-50 px-6 py-4">
              <p className="text-red-600 text-sm font-medium">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Section 1 */}
            <div className="bg-white border border-gray-200 p-8">
              <h2 className="font-serif text-xl font-semibold mb-6 pb-4 border-b border-gray-100">1. Organization Details</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className={labelClass}>Organization / Company Name</label>
                  <input required name="organization_name" value={formData.organization_name} onChange={handleChange} type="text" className={inputClass} placeholder="e.g. Ethiopian Mapping Agency" />
                </div>
                <div>
                  <label className={labelClass}>CEO / Director Name</label>
                  <input required name="ceo_name" value={formData.ceo_name} onChange={handleChange} type="text" className={inputClass} placeholder="e.g. Dr. Abebe Girma" />
                </div>
              </div>
            </div>

            {/* Section 2 */}
            <div className="bg-white border border-gray-200 p-8">
              <h2 className="font-serif text-xl font-semibold mb-6 pb-4 border-b border-gray-100">2. Training Program</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className={labelClass}>Training Field / Program Title</label>
                  <input required name="training_field" value={formData.training_field} onChange={handleChange} type="text" className={inputClass} placeholder="e.g. Advanced GIS & Land Use Mapping" />
                </div>
                <div>
                  <label className={labelClass}>Requested Duration</label>
                  <input required name="training_duration" value={formData.training_duration} onChange={handleChange} type="text" className={inputClass} placeholder="e.g. 5 Days" />
                </div>
                <div>
                  <label className={labelClass}>Number of Trainees</label>
                  <input required name="trainee_count" value={formData.trainee_count} onChange={handleChange} type="number" min="1" className={inputClass} placeholder="e.g. 20" />
                </div>
                <div>
                  <label className={labelClass}>Proposed Start Date</label>
                  <input type="date" name="proposed_training_date" value={formData.proposed_training_date} onChange={handleChange} className={inputClass} required />
                </div>
                <div>
                  <label className={labelClass}>Proposed End Date</label>
                  <input type="date" name="proposed_end_date" value={formData.proposed_end_date} onChange={handleChange} className={inputClass} required />
                </div>
                <div className="md:col-span-2">
                  <label className={labelClass}>Training Proposal Document <span className="normal-case text-gray-400 font-normal">(Required)</span></label>
                  <div className="relative border border-dashed border-gray-200 bg-[#f8f9fa] hover:border-[#0f172a] transition-colors cursor-pointer">
                    <input required type="file" name="attachment" accept=".pdf,.doc,.docx" onChange={handleChange} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                    <div className="flex items-center gap-3 px-5 py-4">
                      <svg className="w-4 h-4 text-gray-300 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                      <p className="text-sm text-gray-400">{formData.attachment ? <span className="text-[#0f172a] font-medium">{formData.attachment.name}</span> : 'Click to attach PDF or DOCX'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3 */}
            <div className="bg-white border border-gray-200 p-8">
              <h2 className="font-serif text-xl font-semibold mb-6 pb-4 border-b border-gray-100">3. Training Objectives</h2>
              <div className="space-y-6">
                <div>
                  <label className={labelClass}>Reason for Training / Goal</label>
                  <textarea required name="training_goal" value={formData.training_goal} onChange={handleChange} className={`${inputClass} min-h-[110px] resize-y`} placeholder="Why does your organization need this training?" />
                </div>
                <div>
                  <label className={labelClass}>Specific Topics & Expected Outcomes</label>
                  <textarea required name="expected_information" value={formData.expected_information} onChange={handleChange} className={`${inputClass} min-h-[110px] resize-y`} placeholder="What skills or knowledge should participants gain?" />
                </div>
              </div>
            </div>

            {/* Submit */}
            <button type="submit" disabled={submitting} className="w-full bg-[#0f172a] text-white py-5 text-xs font-bold uppercase tracking-[2px] hover:bg-[#1e293b] transition-colors duration-300 disabled:opacity-60 flex items-center justify-center gap-3">
              {submitting ? (
                <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Submitting Request...</>
              ) : 'Submit Training Request  →'}
            </button>

            <p className="text-center text-xs text-gray-400 font-light">
              After submission, you can track your request status at{' '}
              <Link href="/my-requests" className="text-[#0f172a] font-semibold hover:underline">My Requests</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function ApplyPage() {
  return (
    <Suspense fallback={
      <div className="fixed inset-0 flex items-center justify-center bg-[#f8f9fa]">
        <div className="w-10 h-10 border-4 border-[#0f172a]/10 border-t-[#0f172a] rounded-full animate-spin" />
      </div>
    }>
      <ApplyForm />
    </Suspense>
  );
}
