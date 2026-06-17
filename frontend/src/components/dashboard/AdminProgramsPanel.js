import React, { useState, useEffect } from 'react';
import { handleFetch } from '@/lib/api';

export default function AdminProgramsPanel({ user }) {
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProgram, setEditingProgram] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '', field: '', goal: '', standard_duration: ''
  });

  const fetchPrograms = async () => {
    try {
      const data = await handleFetch('/admin/programs');
      setPrograms(data.programs || []);
    } catch (err) {
      console.error('Programs fetch error', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPrograms(); }, []);

  const resetForm = () => {
    setFormData({ title: '', field: '', goal: '', standard_duration: '' });
    setEditingProgram(null);
    setShowForm(false);
  };

  const openEdit = (program) => {
    setEditingProgram(program);
    setFormData({
      title: program.title,
      field: program.field,
      goal: program.goal,
      standard_duration: program.standard_duration
    });
    setShowForm(true);
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.field || !formData.goal || !formData.standard_duration) {
      return alert('All fields are required.');
    }
    setActionLoading(true);
    try {
      if (editingProgram) {
        await handleFetch(`/admin/programs/${editingProgram.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData)
        });
      } else {
        await handleFetch('/admin/programs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData)
        });
      }
      resetForm();
      await fetchPrograms();
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleActive = async (program) => {
    setActionLoading(true);
    try {
      await handleFetch(`/admin/programs/${program.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !program.is_active })
      });
      await fetchPrograms();
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex w-full h-full items-center justify-center">
        <div className="w-11 h-11 border-[3px] border-border border-t-gold rounded-full animate-spin" />
      </div>
    );
  }

  const inputClass = "w-full bg-ink2 border border-border text-cream p-4 rounded-xl text-[14px] outline-none focus:border-gold placeholder-muted";

  return (
    <div className="w-full py-8 px-4">
      {/* Header */}
      <div className="flex justify-between items-center mb-10">
        <div>
          <h1 className="text-[32px] font-black text-cream tracking-[-0.5px] mb-2">Training Programs</h1>
          <p className="text-muted text-sm">Manage predefined training programs that appear on the landing page.</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="bg-gold text-ink px-6 py-3 rounded-xl font-extrabold uppercase text-[12px] tracking-wider hover:opacity-80 transition-all"
        >
          + Add Program
        </button>
      </div>

      {/* Programs Table */}
      <div className="bg-ink2 border border-border rounded-2xl overflow-hidden">
        <div className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-4 p-4 border-b border-border text-[10px] font-extrabold text-muted uppercase tracking-[2px]">
          <span>Title</span>
          <span>Field</span>
          <span>Duration</span>
          <span>Status</span>
          <span>Actions</span>
        </div>

        {programs.length === 0 ? (
          <div className="p-8 text-center text-muted">No programs found. Add one above.</div>
        ) : (
          programs.map(p => (
            <div key={p.id} className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-4 p-4 border-b border-border items-center hover:bg-dim transition-colors">
              <div>
                <p className="text-cream font-bold text-[14px]">{p.title}</p>
                <p className="text-muted text-[12px] truncate mt-0.5">{p.goal}</p>
              </div>
              <span className="text-muted text-[13px]">{p.field}</span>
              <span className="text-muted text-[13px]">{p.standard_duration}</span>
              <span className={`text-[11px] font-bold uppercase ${p.is_active ? 'text-green-500' : 'text-red-500'}`}>
                {p.is_active ? 'Active' : 'Inactive'}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => openEdit(p)}
                  className="text-[11px] text-gold font-bold uppercase tracking-wider hover:underline"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleToggleActive(p)}
                  disabled={actionLoading}
                  className={`text-[11px] font-bold uppercase tracking-wider hover:underline ${p.is_active ? 'text-red-500' : 'text-green-500'}`}
                >
                  {p.is_active ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 backdrop-blur-sm">
          <div className="bg-ink2 border border-border-gold p-8 rounded-2xl max-w-lg w-full">
            <h3 className="text-xl font-bold text-cream mb-6">
              {editingProgram ? 'Edit Program' : 'Add New Program'}
            </h3>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-[10px] font-extrabold text-muted uppercase tracking-[2px] mb-2">Title</label>
                <input
                  value={formData.title}
                  onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  className={inputClass}
                  placeholder="e.g. Advanced GIS & Land Use Mapping"
                />
              </div>
              <div>
                <label className="block text-[10px] font-extrabold text-muted uppercase tracking-[2px] mb-2">Field</label>
                <input
                  value={formData.field}
                  onChange={e => setFormData(prev => ({ ...prev, field: e.target.value }))}
                  className={inputClass}
                  placeholder="e.g. GIS"
                />
              </div>
              <div>
                <label className="block text-[10px] font-extrabold text-muted uppercase tracking-[2px] mb-2">Goal / Description</label>
                <textarea
                  value={formData.goal}
                  onChange={e => setFormData(prev => ({ ...prev, goal: e.target.value }))}
                  className={`${inputClass} min-h-[100px] resize-none`}
                  placeholder="What participants will learn..."
                />
              </div>
              <div>
                <label className="block text-[10px] font-extrabold text-muted uppercase tracking-[2px] mb-2">Standard Duration</label>
                <input
                  value={formData.standard_duration}
                  onChange={e => setFormData(prev => ({ ...prev, standard_duration: e.target.value }))}
                  className={inputClass}
                  placeholder="e.g. 5 Days"
                />
              </div>
            </div>

            <div className="flex justify-end gap-4">
              <button
                onClick={resetForm}
                className="px-6 py-3 rounded-xl text-muted hover:text-cream transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={actionLoading}
                className="bg-gold text-ink px-8 py-3 rounded-xl font-extrabold uppercase tracking-wider hover:opacity-80 transition-all disabled:opacity-50"
              >
                {actionLoading ? 'Saving...' : editingProgram ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
