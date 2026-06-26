'use client';
import React, { useState, useEffect, useRef } from 'react';
import { handleFetch } from '@/lib/api';

/**
 * DiscussionHub — replaces the old full ChatHub.
 *
 * NEW WORKFLOW:
 *   - Staff:  Can send a text message (request/note) to the client.
 *             Can see any files the client has uploaded in response.
 *   - Client: Can read the staff's latest message/note.
 *             Can ONLY respond by uploading a file (no free-text replies).
 *
 * The underlying data model (chat_history + message_attachments) is reused
 * unchanged from the old chat system — only the UI behaviour is restricted.
 *
 * OLD ChatHub.js is kept as-is for reference but is no longer rendered anywhere.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';

function getFileUrl(attachmentId, download = false) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : '';
  return `${API_BASE}/chat/attachments/${attachmentId}?token=${encodeURIComponent(token)}${download ? '&download=1' : ''}`;
}

function fileIcon(mimeType) {
  if (!mimeType) return '📎';
  if (mimeType.startsWith('image/')) return '🖼️';
  if (mimeType.includes('pdf')) return '📄';
  if (mimeType.includes('word')) return '📝';
  if (mimeType.includes('sheet') || mimeType.includes('excel')) return '📊';
  if (mimeType.includes('zip')) return '🗜️';
  return '📎';
}

export default function DiscussionHub({ requestId, currentUserId, userRole }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  const [staffNote, setStaffNote] = useState('');
  const [sending, setSending] = useState(false);
  // Client-only state
  const [clientFile, setClientFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const [viewLoadingId, setViewLoadingId] = useState(null);

  const handleViewFile = async (attachmentId, e) => {
    if (e) e.preventDefault();
    const newWindow = window.open('', '_blank');
    if (newWindow) {
      newWindow.document.write('<body style="background:#111;color:#fff;display:flex;align-items:center;justify-content:center;font-family:sans-serif;height:100vh;margin:0;">Loading document securely...</body>');
    }
    setViewLoadingId(attachmentId);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE}/chat/attachments/${attachmentId}?token=${encodeURIComponent(token)}`);
      if (!res.ok) throw new Error('Failed to load file');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      if (newWindow) {
        newWindow.location.href = url;
      } else {
        window.open(url, '_blank');
      }
    } catch (err) {
      if (newWindow) newWindow.close();
      alert('Could not load file for viewing: ' + err.message);
    } finally {
      setViewLoadingId(null);
    }
  };

  // ── Fetch messages ──────────────────────────────────────────────────
  const fetchMessages = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const data = await handleFetch(`/chat/${requestId}`);
      setMessages(data.messages || []);
    } catch (err) {
      console.error('DiscussionHub fetch error:', err);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages(true);
    // Lightweight polling every 5 s
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') fetchMessages(false);
    }, 5000);
    return () => clearInterval(id);
  }, [requestId]);

  // ── Derived data ────────────────────────────────────────────────────
  // All messages sent by staff (text notes)
  const staffMessages = messages.filter(
    m => m.users?.role === 'staff' && m.message_text
  );
  // Latest staff message to show to client
  const latestStaffMessage = staffMessages[staffMessages.length - 1];

  // All messages that contain a client file upload
  const clientFiles = messages.filter(
    m => m.users?.role === 'client' && m.message_attachments?.length > 0
  );

  // ── Staff: send a text note ─────────────────────────────────────────
  const handleSendNote = async (e) => {
    e.preventDefault();
    if (!staffNote.trim()) return;
    setSending(true);
    try {
      await handleFetch(`/chat/${requestId}`, {
        method: 'POST',
        body: JSON.stringify({ message: staffNote.trim() }),
        headers: { 'Content-Type': 'application/json' }
      });
      setStaffNote('');
      await fetchMessages(false);
    } catch (err) {
      alert(`Error sending message: ${err.message}`);
    } finally {
      setSending(false);
    }
  };

  // ── Client: upload a file response ──────────────────────────────────
  const handleUploadFile = async (e) => {
    e.preventDefault();
    if (!clientFile) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('attachment', clientFile);
      await handleFetch(`/chat/${requestId}`, { method: 'POST', body: form });
      setClientFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await fetchMessages(false);
    } catch (err) {
      alert(`Error uploading file: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  // ── Loading skeleton ────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center h-48 bg-white border border-gray-100">
        <div className="w-6 h-6 border-2 border-gray-200 border-t-[#C9822B] rounded-full animate-spin" />
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════
  // STAFF VIEW
  // ════════════════════════════════════════════════════════════════════
  if (userRole === 'staff') {
    return (
      <>
      <div className="flex flex-col gap-6 w-full">

        {/* ── Send a request/note to the client ── */}
        <div className="bg-[var(--dash-surface)] border border-[var(--dash-border)] p-6">
          <p className="text-[10px] font-bold text-[var(--dash-ink3)] uppercase tracking-[2px] mb-3">
            Send a Request to Client
          </p>
          <form onSubmit={handleSendNote} className="flex flex-col gap-3">
            <textarea
              value={staffNote}
              onChange={e => setStaffNote(e.target.value)}
              placeholder="Type what you need from the client (e.g. &quot;Please upload your signed curriculum document.&quot;)"
              className="w-full bg-[var(--dash-surface2)] border border-[var(--dash-border)] p-4 text-[var(--dash-ink)] text-[13px] outline-none focus:border-[var(--dash-gold)] min-h-[100px] resize-y"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={sending || !staffNote.trim()}
                className="dash-btn btn-gold px-6 py-2"
              >
                {sending ? 'Sending...' : 'Send Request →'}
              </button>
            </div>
          </form>
        </div>

        {/* ── Previous messages sent ── */}
        {staffMessages.length > 0 && (
          <div className="bg-[var(--dash-surface)] border border-[var(--dash-border)] p-6">
            <p className="text-[10px] font-bold text-[var(--dash-ink3)] uppercase tracking-[2px] mb-4">
              Your Previous Requests ({staffMessages.length})
            </p>
            <div className="flex flex-col gap-3">
              {staffMessages.map(msg => (
                <div key={msg.chat_id} className="border-l-2 border-[var(--dash-gold)] pl-4">
                  <p className="text-[var(--dash-ink)] text-[13px]">{msg.message_text}</p>
                  <p className="text-[10px] text-[var(--dash-ink3)] mt-1">
                    {new Date(msg.sent_at).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Files uploaded by the client ── */}
        <div className="bg-[var(--dash-surface)] border border-[var(--dash-border)] p-6">
          <p className="text-[10px] font-bold text-[var(--dash-ink3)] uppercase tracking-[2px] mb-4">
            Client Uploaded Files ({clientFiles.reduce((a, m) => a + m.message_attachments.length, 0)})
          </p>
          {clientFiles.length === 0 ? (
            <p className="text-[var(--dash-ink3)] text-[13px]">No files received from client yet.</p>
          ) : (
            <div className="flex flex-col gap-4">
              {clientFiles.map(msg =>
                msg.message_attachments.map(att => (
                  <div key={att.attachment_id} className="flex items-center gap-3 bg-[var(--dash-surface2)] border border-[var(--dash-border)] p-3">
                    <span className="text-xl">{fileIcon(att.mime_type)}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[var(--dash-ink)] text-[13px] font-semibold truncate">{att.file_name}</p>
                      <p className="text-[10px] text-[var(--dash-ink3)]">
                        Uploaded {new Date(msg.sent_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex flex-col gap-2 shrink-0">

                      <a
                        href={getFileUrl(att.attachment_id, true)}
                        className="dash-btn btn-outline px-3 py-1 text-[11px]"
                      >
                        Download
                      </a>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </>
    );
  }

  // ════════════════════════════════════════════════════════════════════
  // CLIENT VIEW
  // ════════════════════════════════════════════════════════════════════
  return (
    <>
    <div className="flex flex-col gap-6 w-full">

      {/* ── Latest staff message ── */}
      <div className="bg-white border border-gray-100 shadow-sm p-6">
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-4">
          Message from Staff
        </p>
        {latestStaffMessage ? (
          <div>
            <div className="bg-[#FBF8F4] border-l-4 border-[#C9822B] p-4 mb-3">
              <p className="text-[14px] text-gray-800 leading-relaxed">{latestStaffMessage.message_text}</p>
            </div>
            <p className="text-[11px] text-gray-400">
              Sent {new Date(latestStaffMessage.sent_at).toLocaleString()}
            </p>
            {staffMessages.length > 1 && (
              <details className="mt-4">
                <summary className="text-[11px] text-[#C9822B] cursor-pointer font-semibold">
                  View {staffMessages.length - 1} earlier message(s)
                </summary>
                <div className="mt-3 flex flex-col gap-3 border-t border-gray-100 pt-3">
                  {staffMessages.slice(0, -1).reverse().map(msg => (
                    <div key={msg.chat_id} className="border-l-2 border-gray-200 pl-3">
                      <p className="text-[13px] text-gray-600">{msg.message_text}</p>
                      <p className="text-[10px] text-gray-400 mt-1">{new Date(msg.sent_at).toLocaleString()}</p>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>
        ) : (
          <p className="text-gray-400 text-[13px]">No message from staff yet. Check back later.</p>
        )}
      </div>

      {/* ── Client file upload response ── */}
      <div className="bg-white border border-gray-100 shadow-sm p-6">
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-2">
          Upload a Document in Response
        </p>
        <p className="text-[12px] text-gray-400 mb-4">
          You can only respond by sending a file (PDF, Word, image, etc.).
        </p>
        <form onSubmit={handleUploadFile} className="flex flex-col gap-4 pb-4">
          <div className="relative border border-dashed border-gray-300 bg-gray-50 hover:border-[#C9822B] transition-colors cursor-pointer">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
              onChange={e => setClientFile(e.target.files[0])}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="flex items-center gap-3 px-5 py-4">
              <span className="text-lg">📎</span>
              <p className="text-[13px] text-gray-400">
                {clientFile
                  ? <span className="text-gray-900 font-semibold">{clientFile.name}</span>
                  : 'Click to select a file to send to staff'}
              </p>
            </div>
          </div>
          {clientFile && (
            <div className="flex justify-between items-center">
              <button
                type="button"
                onClick={() => { setClientFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                className="text-[12px] text-red-500 hover:underline"
              >
                Remove file
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="bg-[#C9822B] text-white px-6 py-3 text-xs font-bold uppercase tracking-[2px] hover:bg-[#B07020] transition-colors disabled:opacity-60"
              >
                {uploading ? 'Uploading...' : 'Send File →'}
              </button>
            </div>
          )}
        </form>

        {/* Files the client has already sent */}
        {clientFiles.length > 0 && (
          <div className="mt-6 border-t border-gray-100 pt-5">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-3">
              Your Uploaded Files
            </p>
            <div className="flex flex-col gap-3">
              {clientFiles.map(msg =>
                msg.message_attachments.map(att => (
                  <div key={att.attachment_id} className="flex items-center gap-3 bg-gray-50 border border-gray-100 p-3">
                    <span>{fileIcon(att.mime_type)}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] text-gray-700 font-medium truncate">{att.file_name}</p>
                      <p className="text-[10px] text-gray-400">{new Date(msg.sent_at).toLocaleString()}</p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={(e) => handleViewFile(att.attachment_id, e)}
                        disabled={viewLoadingId === att.attachment_id}
                        className="text-[11px] text-[#C9822B] font-semibold hover:underline disabled:opacity-50"
                      >
                        {viewLoadingId === att.attachment_id ? 'Loading...' : 'View'}
                      </button>
                      <a
                        href={getFileUrl(att.attachment_id, true)}
                        className="text-[11px] text-[#C9822B] font-semibold hover:underline"
                      >
                        Download
                      </a>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
    </>
  );
}
