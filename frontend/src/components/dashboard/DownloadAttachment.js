import React, { useState } from 'react';

export default function DownloadAttachment({ requestId, attachmentPath, label = "Proposal Document", apiEndpoint }) {
  if (!attachmentPath) return null;

  // Default endpoint: /requests/:id/download. Can be overridden (e.g. /agreements/:id/download)
  const endpoint = apiEndpoint || `/requests/${requestId}/download`;

  const getFileUrl = (download = false) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : '';
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';
    return `${apiUrl}${endpoint}?token=${encodeURIComponent(token)}${download ? '&download=1' : ''}`;
  };

  return (
    <div>
      {label && <div className="section-label">{label}</div>}
      <div className="flex gap-2 mt-2">
        <a 
          href={getFileUrl(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--dash-surface3)] border border-[var(--dash-border)] hover:border-[var(--dash-gold)] text-[var(--dash-ink)] text-[12px] font-medium transition-colors rounded-md"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          Download Document
        </a>
      </div>
    </div>
  );
}
