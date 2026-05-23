import React, { useState, useEffect } from 'react';
import { handleFetch } from '@/lib/api';

export default function AnalyticsDashboard({ user }) {
  const [metrics, setMetrics] = useState(null);
  const [byMonth, setByMonth] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const data = await handleFetch('/admin/analytics');
        setMetrics(data.metrics);
        setByMonth(data.byMonth || []);
      } catch (err) {
        console.error('Analytics fetch error', err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  if (loading) {
    return (
      <div className="flex w-full h-full items-center justify-center">
        <div className="w-11 h-11 border-[3px] border-white/10 border-t-[#E9ED2B] rounded-full animate-spin" />
      </div>
    );
  }

  if (!metrics) {
    return <div className="text-[#8E8E93] text-center py-20">Failed to load analytics.</div>;
  }

  const cards = [
    { label: 'Total Requests', value: metrics.total, color: '#E9ED2B', bg: 'rgba(233,237,43,0.08)' },
    { label: 'Pending Review', value: metrics.pending, color: '#3B82F6', bg: 'rgba(59,130,246,0.08)' },
    { label: 'In Negotiation', value: metrics.negotiation, color: '#F59E0B', bg: 'rgba(245,158,11,0.08)' },
    { label: 'Completed', value: metrics.completed, color: '#22C55E', bg: 'rgba(34,197,94,0.08)' },
    { label: 'Declined', value: metrics.declined, color: '#EF4444', bg: 'rgba(239,68,68,0.08)' },
  ];

  const maxCount = Math.max(...byMonth.map(m => m.count), 1);

  return (
    <div className="w-full py-8 px-4">
      {/* Header */}
      <div className="mb-10">
        <h1 className="text-[32px] font-black text-white tracking-[-0.5px] mb-2">Analytics Overview</h1>
        <p className="text-[#8E8E93] text-sm">Real-time metrics across all training requests.</p>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-12">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl p-6 border border-white/5"
            style={{ background: card.bg }}
          >
            <p className="text-[10px] font-extrabold uppercase tracking-[2px] text-[#8E8E93] mb-3">
              {card.label}
            </p>
            <p className="text-[36px] font-black leading-none" style={{ color: card.color }}>
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Chart: Requests by Month */}
      <div className="bg-[#111114] border border-white/5 rounded-2xl p-8">
        <h2 className="text-[14px] font-extrabold text-white uppercase tracking-[1px] mb-8">
          Requests — Last 6 Months
        </h2>

        {byMonth.length === 0 ? (
          <p className="text-[#8E8E93] text-sm text-center py-8">No data yet.</p>
        ) : (
          <div className="flex items-end gap-4 h-[200px]">
            {byMonth.map((m) => {
              const height = Math.max((m.count / maxCount) * 100, 5);
              return (
                <div key={m.month} className="flex-1 flex flex-col items-center gap-2 justify-end h-full">
                  <span className="text-[12px] font-bold text-[#E9ED2B]">{m.count}</span>
                  <div
                    className="w-full rounded-t-lg transition-all duration-500"
                    style={{
                      height: `${height}%`,
                      background: 'linear-gradient(to top, rgba(233,237,43,0.3), rgba(233,237,43,0.8))'
                    }}
                  />
                  <span className="text-[10px] text-[#8E8E93] font-bold">{m.month}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Completion Rate */}
      {metrics.total > 0 && (
        <div className="mt-8 bg-[#111114] border border-white/5 rounded-2xl p-8">
          <h2 className="text-[14px] font-extrabold text-white uppercase tracking-[1px] mb-6">
            Success Rate
          </h2>
          <div className="relative h-4 rounded-full bg-white/5 overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 rounded-full transition-all duration-1000"
              style={{
                width: `${(metrics.completed / metrics.total) * 100}%`,
                background: 'linear-gradient(to right, #22C55E, #16A34A)'
              }}
            />
          </div>
          <div className="flex justify-between mt-3">
            <span className="text-[11px] text-[#8E8E93]">
              {metrics.completed} of {metrics.total} completed
            </span>
            <span className="text-[14px] font-bold text-green-400">
              {((metrics.completed / metrics.total) * 100).toFixed(1)}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
