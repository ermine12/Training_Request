'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import PublicNav from '@/components/public/PublicNav';
import { handleFetch } from '@/lib/api';

// Programs will be fetched dynamically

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
    training_place: '',
    training_place_other: '',
    tea_break: '',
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
  }, [programId, router]);

  // Pre-fill form from URL param dynamically
  useEffect(() => {
    if (!programId) return;
    const fetchProgram = async () => {
      try {
        const res = await handleFetch('/programs');
        if (res.programs) {
          const found = res.programs.find(p => p.id === programId);
          if (found) {
            setPrefilledProgram(found);
            setFormData(prev => ({
              ...prev,
              training_field: found.title,
              training_duration: found.standard_duration,
              training_goal: found.goal,
              predefined_program_id: found.id,
            }));
          }
        }
      } catch (err) {
        console.error("Failed to fetch programs", err);
      }
    };
    fetchProgram();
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

    // Resolve training_place: if "Other" was selected, use the custom text value
    const resolvedFormData = {
      ...formData,
      training_place: formData.training_place === 'Other'
        ? (formData.training_place_other || 'Other')
        : formData.training_place,
    };

    Object.keys(resolvedFormData).forEach(key => {
      // Skip the helper field — it's already merged into training_place above
      if (key === 'training_place_other') return;
      if (resolvedFormData[key] !== null && resolvedFormData[key] !== '') {
        payload.append(key, resolvedFormData[key]);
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

  const inputClass = "w-full bg-white border border-gray-200 text-gray-900 px-5 py-4 text-sm outline-none focus:border-[#C9822B] transition-colors placeholder-gray-400 font-sans";
  const labelClass = "block text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-2 font-sans";

  return (
    <div className="font-sans text-gray-900 bg-[#F8F5F0] min-h-screen pb-20">
      <div className="page-nav-wrapper">
        <PublicNav />
      </div>

      {/* Page header */}
      <div className="pt-8">
        <div className="max-w-3xl mx-auto px-6 mb-10">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-[10px] text-gray-500 uppercase tracking-[3px] font-bold mb-8">
            <Link href="/" className="hover:text-[#C9822B] transition-colors">Programs</Link>
            <span>→</span>
            <span className="text-[#C9822B]">Request Training</span>
          </div>
          <p className="text-[10px] font-bold text-[#C9822B] uppercase tracking-[3px] mb-3">Application Form</p>
          <h1 className="font-serif text-4xl md:text-5xl text-[#0A1930] font-bold leading-tight">
            Request a Training Program
          </h1>
          {prefilledProgram && (
            <div className="mt-5 flex items-center gap-3">
              <div className="w-1.5 h-1.5 rounded-full bg-[#C9822B]" />
              <p className="text-[14px] text-gray-600">
                Applying for: <span className="text-[#0A1930] font-semibold">{prefilledProgram.title}</span>
              </p>
            </div>
          )}
        </div>

        {/* Form */}
        <div className="max-w-3xl mx-auto px-6">

          {error && (
            <div className="mb-8 border border-red-200 bg-red-50 px-6 py-4">
              <p className="text-red-600 text-[13px] font-medium font-sans">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Section 1 */}
            <div className="bg-white border border-gray-100 shadow-sm p-8">
              {/* <h2 className="font-serif text-2xl font-bold mb-6 pb-4 border-b border-gray-100 text-[#0A1930]">1. Organization Details</h2> */}
              <h2 className="font-serif text-2xl font-bold mb-6 pb-4 border-b border-gray-100 text-[#0A1930]">1. Organization or Personal Details</h2>
              <p className="text-[13px] text-gray-500 mb-5 font-sans">Fill in your organization details if applying on behalf of an organization, or your personal details if applying as a private individual.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  {/* <label className={labelClass}>Organization / Company Name</label> */}
                  <label className={labelClass}>Organization Name <span className="normal-case text-gray-400 font-normal">(if applicable)</span></label>
                  <input name="organization_name" value={formData.organization_name} onChange={handleChange} type="text" className={inputClass} placeholder="e.g. Ethiopian Mapping Agency" />
                </div>
                <div>
                  {/* <label className={labelClass}>CEO / Director Name</label> */}
                  <label className={labelClass}>Full Name <span className="normal-case text-gray-400 font-normal">(CEO / Director or Personal Name)</span></label>
                  <input required name="ceo_name" value={formData.ceo_name} onChange={handleChange} type="text" className={inputClass} placeholder="e.g. Dr. Abebe Girma" />
                </div>
              </div>
            </div>

            {/* Section 2 */}
            <div className="bg-white border border-gray-100 shadow-sm p-8">
              <h2 className="font-serif text-2xl font-bold mb-6 pb-4 border-b border-gray-100 text-[#0A1930]">2. Training Program</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className={labelClass}>Training Field / Program Title</label>
                  <input required name="training_field" value={formData.training_field} onChange={handleChange} type="text" className={`${inputClass} ${prefilledProgram ? 'opacity-50 cursor-not-allowed bg-gray-50' : ''}`} placeholder="e.g. Advanced GIS & Land Use Mapping" readOnly={!!prefilledProgram} />
                </div>
                <div>
                  <label className={labelClass}>Requested Duration</label>
                  <input required name="training_duration" value={formData.training_duration} onChange={handleChange} type="text" className={`${inputClass} ${prefilledProgram ? 'opacity-50 cursor-not-allowed bg-gray-50' : ''}`} placeholder="e.g. 5 Days" readOnly={!!prefilledProgram} />
                </div>
                <div>
                  <label className={labelClass}>Number of Trainees</label>
                  <input required name="trainee_count" value={formData.trainee_count} onChange={handleChange} type="number" min="1" className={inputClass} placeholder="e.g. 20" />
                </div>
                <div>
                  <label className={labelClass}>Proposed Start Date</label>
                  <div style={{ position: 'relative' }}>
                    <input type="date" name="proposed_training_date" value={formData.proposed_training_date} onChange={handleChange} className={inputClass} required id="apply-start-date"
                      style={{ colorScheme: 'light', paddingRight: '48px' }} />
                    <button type="button" onClick={() => document.getElementById('apply-start-date').showPicker()}
                      style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#475569', padding: '4px', display: 'flex', alignItems: 'center' }}
                    >
                      <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                    </button>
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Proposed End Date</label>
                  <div style={{ position: 'relative' }}>
                    <input type="date" name="proposed_end_date" value={formData.proposed_end_date} onChange={handleChange} className={inputClass} required id="apply-end-date"
                      style={{ colorScheme: 'light', paddingRight: '48px' }} />
                    <button type="button" onClick={() => document.getElementById('apply-end-date').showPicker()}
                      style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#475569', padding: '4px', display: 'flex', alignItems: 'center' }}
                    >
                      <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                    </button>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className={labelClass}>Training Place</label>
                  <select
                    required
                    name="training_place"
                    value={formData.training_place}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="">— Select a location —</option>
                    <option value="SSIG office">SSIG Office</option>
                    <option value="Addis Ababa">Addis Ababa</option>
                    <option value="Adama">Adama</option>
                    <option value="Other">Other</option>
                  </select>
                  {formData.training_place === 'Other' && (
                    <input
                      name="training_place_other"
                      value={formData.training_place_other}
                      onChange={handleChange}
                      type="text"
                      className={`${inputClass} mt-3`}
                      placeholder="Please specify the location"
                      required
                    />
                  )}
                </div>
                <div className="md:col-span-2">
                  <label className={labelClass}>Tea Break Responsibility <span className="normal-case text-gray-400 font-normal">(Who provides the tea break?)</span></label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="tea_break"
                        value="SSIG"
                        checked={formData.tea_break === 'SSIG'}
                        onChange={handleChange}
                        className="accent-[#C9822B] w-4 h-4"
                        required
                      />
                      <span className="text-sm text-gray-700 font-sans">Provided by SSIG</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="tea_break"
                        value="Them"
                        checked={formData.tea_break === 'Them'}
                        onChange={handleChange}
                        className="accent-[#C9822B] w-4 h-4"
                      />
                      <span className="text-sm text-gray-700 font-sans">Managed by Your Team</span>
                    </label>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className={labelClass}>Training Request Document <span className="normal-case text-gray-400 font-normal">(Required)</span></label>
                  <div className="relative border border-dashed border-gray-300 bg-white hover:border-[#C9822B] transition-colors cursor-pointer">
                    <input required type="file" name="attachment" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx" onChange={handleChange} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                    <div className="flex items-center gap-3 px-5 py-4">
                      <svg className="w-4 h-4 text-gray-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                      <p className="text-[14px] text-gray-400 font-sans">{formData.attachment ? <span className="text-gray-900 font-medium">{formData.attachment.name}</span> : 'Click to attach PDF or DOCX'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3 */}
            <div className="bg-white border border-gray-100 shadow-sm p-8">
              {/* <h2 className="font-serif text-2xl font-bold mb-6 pb-4 border-b border-gray-100 text-[#0A1930]">3. Objectives &amp; Requirements</h2> */}
              <h2 className="font-serif text-2xl font-bold mb-6 pb-4 border-b border-gray-100 text-[#0A1930]">3. Purpose of Training</h2>
              <div className="space-y-6">
                <div>
                  <label className={labelClass}>What is the main goal of this training?</label>
                  <textarea required name="training_goal" value={formData.training_goal} onChange={handleChange} rows={3} className={`${inputClass} ${prefilledProgram ? 'opacity-50 cursor-not-allowed bg-gray-50' : ''}`} placeholder="Describe the objectives..." readOnly={!!prefilledProgram}></textarea>
                </div>
                <div>
                  {/* <label className={labelClass}>Specific information/skills expected</label> */}
                  <label className={labelClass}>Additional Information</label>
                  <textarea required name="expected_information" value={formData.expected_information} onChange={handleChange} rows={3} className={inputClass} placeholder="Any additional details, special requirements, or expected outcomes..."></textarea>
                </div>
              </div>
            </div>

            {/* Submit */}
            <button type="submit" disabled={submitting} className="w-full bg-[#C9822B] text-white py-5 text-xs font-bold uppercase tracking-[2px] hover:bg-[#B07020] transition-colors duration-300 disabled:opacity-60 flex items-center justify-center gap-3 font-sans shadow-sm">
              {submitting ? (
                <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Submitting Request...</>
              ) : 'Submit Training Request  →'}
            </button>

            <p className="text-center text-[12px] text-gray-400 font-sans">
              After submission, you can track your request status at{' '}
              <Link href="/my-requests" className="text-[#C9822B] font-semibold hover:underline">My Requests</Link>
            </p>
          </form>
        </div>
      </div>

      <style>{`
        input[type="date"]::-webkit-calendar-picker-indicator {
          opacity: 0;
          position: absolute;
          width: 100%;
          height: 100%;
          top: 0; left: 0;
          cursor: pointer;
        }
        input[type="date"] { color-scheme: light; position: relative; }
      `}</style>
    </div>
  );
}

export default function ApplyPage() {
  return (
    <Suspense fallback={
      <div className="fixed inset-0 flex items-center justify-center bg-[#F8F5F0]">
        <div className="w-10 h-10 border-4 border-gray-200 border-t-[#C9822B] rounded-full animate-spin" />
      </div>
    }>
      <ApplyForm />
    </Suspense>
  );
}
