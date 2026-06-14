import React, { useState } from 'react';

export default function DownloadAttachment({ requestId, attachmentPath, label = "Download Proposal Document" }) {
  const [downloading, setDownloading] = useState(false);

  if (!attachmentPath) return null;

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const token = localStorage.getItem('token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';
      
      const response = await fetch(`${apiUrl}/requests/${requestId}/download`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to download file');
      }
      
      // Try to get filename from Content-Disposition
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = 'proposal_document';
      if (contentDisposition) {
        const match = contentDisposition.match(/filename="?([^"]+)"?/);
        if (match) filename = match[1];
      } else {
        // Fallback to extraction from path
        filename = attachmentPath.split('/').pop().split('\\').pop() || filename;
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      alert(`Download error: ${err.message}`);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div>
      <div className="section-label">{label}</div>
      <button 
        onClick={handleDownload}
        disabled={downloading}
        className="inline-flex items-center gap-2 mt-2 px-4 py-2 bg-[var(--dash-surface3)] border border-[var(--dash-border)] hover:border-[var(--dash-gold)] text-[var(--dash-ink)] text-[12px] font-medium transition-colors disabled:opacity-50"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
          <polyline points="7 10 12 15 17 10"></polyline>
          <line x1="12" y1="15" x2="12" y2="3"></line>
        </svg>
        {downloading ? 'Downloading...' : 'Download File'}
      </button>
    </div>
  );
}
