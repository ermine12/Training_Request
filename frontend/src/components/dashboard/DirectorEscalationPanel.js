import React, { useState, useEffect, useCallback } from 'react';
import { handleFetch } from '@/lib/api';

export default function DirectorEscalationPanel({ user }) {
  const [escalations, setEscalations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEscalation, setSelectedEscalation] = useState(null);
  const [directorComment, setDirectorComment] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchEscalations = useCallback(async () => {
    try {
      setLoading(true);
      const res = await handleFetch('/escalations/pending');
      const list = res.escalations || [];
      setEscalations(list);
      setSelectedEscalation(previous => list.find(item => item.escalation_id === previous?.escalation_id) || list[0] || null);
    } catch (err) {
      console.error('Failed to fetch escalations', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchEscalations(); }, [fetchEscalations]);

  const handleDecision = async (action) => {
    if (!directorComment.trim()) return alert('Please add a comment before deciding.');
    if (!selectedEscalation) return;
    setActionLoading(true);
    try {
      await handleFetch(`/escalations/${selectedEscalation.escalation_id}/director-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, director_comment: directorComment })
      });
      setDirectorComment('');
      setSelectedEscalation(null);
      await fetchEscalations();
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

  return (
    <div className="flex w-full h-full gap-6 overflow-hidden px-10">

      {/* LEFT: Escalation List */}
      <section className="w-[350px] flex flex-col border-r border-border pr-6 overflow-y-auto pb-6 custom-scrollbar h-full">
        <h2 className="text-[11px] font-extrabold text-muted uppercase tracking-[2px] mb-6 pl-2">
          Awaiting Director Decision ({escalations.length})
        </h2>
        <div className="flex flex-col gap-3">
          {escalations.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-3xl mb-4">✓</p>
              <p className="text-muted text-[13px]">No escalations pending.</p>
            </div>
          ) : (
            escalations.map(esc => (
              <button
                key={esc.escalation_id}
                onClick={() => { setSelectedEscalation(esc); setDirectorComment(''); }}
                className={`text-left p-5 rounded-2xl transition-all duration-200 border ${
                  selectedEscalation?.escalation_id === esc.escalation_id
                    ? 'bg-ink2 border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.1)]'
                    : 'bg-ink border-border hover:border-gold/30'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-[10px] font-extrabold text-red-500 uppercase tracking-wider bg-red-500/10 px-2 py-0.5 rounded">
                    ESCALATED
                  </span>
                  <span className="text-[10px] text-muted">{new Date(esc.created_at).toLocaleDateString()}</span>
                </div>
                <h3 className="font-bold text-[15px] text-cream truncate">
                  {esc.training_requests?.training_field}
                </h3>
                <p className="text-[12px] text-muted mt-1 truncate">
                  PM Comment: {esc.pm_comment || 'None'}
                </p>
              </button>
            ))
          )}
        </div>
      </section>

      {/* RIGHT: Decision Panel */}
      <section className="flex-1 flex flex-col overflow-y-auto pb-6 pr-4 custom-scrollbar h-full">
        {!selectedEscalation ? (
          <div className="flex flex-1 items-center justify-center text-muted">
            Select an escalation to make a final decision
          </div>
        ) : (
          <div className="workspace-card rounded-[24px] p-10">
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
              <span className="text-[11px] font-extrabold text-red-500 uppercase tracking-[2px]">
                Final Director Decision Required
              </span>
            </div>

            <h1 className="text-[36px] font-black text-cream leading-tight mb-1">
              {selectedEscalation.training_requests?.training_field}
            </h1>
            <p className="text-gold font-bold mb-10">
              {selectedEscalation.training_requests?.organization_name}
            </p>

            {/* Chain of comments */}
            <div className="space-y-4 mb-8">
              <div className="bg-ink2 border border-red-500/20 rounded-2xl p-6">
                <p className="text-[10px] font-extrabold text-muted uppercase tracking-[2px] mb-3">
                  Staff Rejection Reason
                </p>
                <p className="text-cream leading-relaxed">{selectedEscalation.reason}</p>
              </div>

              {selectedEscalation.pm_comment && (
                <div className="bg-ink2 border border-gold/20 rounded-2xl p-6">
                  <p className="text-[10px] font-extrabold text-muted uppercase tracking-[2px] mb-3">
                    Program Manager&apos;s Comment
                  </p>
                  <p className="text-cream leading-relaxed">{selectedEscalation.pm_comment}</p>
                </div>
              )}
            </div>

            {/* Director Decision */}
            <div className="bg-ink rounded-2xl p-6 border border-border">
              <h3 className="text-[14px] font-extrabold text-cream uppercase tracking-[1px] mb-2">
                Your Final Ruling
              </h3>
              <p className="text-muted text-sm mb-5">
                <strong className="text-red-400">Approve Rejection</strong> — The client&apos;s request is officially declined and they are notified.
                <br />
                <strong className="text-gold">Return to Negotiate</strong> — Staff and PM are instructed to resume negotiations. Client sees no change.
              </p>

              <textarea
                value={directorComment}
                onChange={e => setDirectorComment(e.target.value)}
                className="w-full bg-ink2 border border-border rounded-xl p-4 text-cream placeholder-muted outline-none focus:border-gold/50 min-h-[120px] mb-6 resize-none"
                placeholder="Add your final comment / ruling..."
              />

              <div className="flex gap-4">
                <button
                  onClick={() => handleDecision('approve')}
                  disabled={actionLoading || !directorComment.trim()}
                  className="flex-1 bg-red-600 text-white py-4 rounded-xl font-extrabold uppercase tracking-wider hover:bg-red-700 transition-colors disabled:opacity-50"
                >
                  {actionLoading ? 'Processing...' : '✕ Approve Rejection — Decline Client'}
                </button>
                <button
                  onClick={() => handleDecision('return')}
                  disabled={actionLoading || !directorComment.trim()}
                  className="flex-1 bg-ink2 text-gold border border-gold/30 py-4 rounded-xl font-extrabold uppercase tracking-wider hover:border-gold transition-colors disabled:opacity-50"
                >
                  {actionLoading ? 'Processing...' : '↩ Return — Keep Negotiating'}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.2); }
      `}} />
    </div>
  );
}
