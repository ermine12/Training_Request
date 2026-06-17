import React, { useState, useEffect, useRef } from 'react';
import { handleFetch } from '@/lib/api';

export default function ChatHub({ requestId, currentUserId }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef(null);
  const fileInputRef = useRef(null);

  const fetchMessages = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const data = await handleFetch(`/chat/${requestId}`);
      setMessages(data.messages || []);
    } catch (err) {
      console.error('Error fetching chat:', err);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages(true);
    // Polling every 3 seconds
    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchMessages(false);
      }
    }, 3000);
    
    return () => clearInterval(intervalId);
  }, [requestId]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() && !selectedFile) return;

    setSending(true);
    try {
      if (selectedFile) {
        const formData = new FormData();
        if (newMessage.trim()) formData.append('message', newMessage);
        formData.append('attachment', selectedFile);

        await handleFetch(`/chat/${requestId}`, {
          method: 'POST',
          body: formData
        });
      } else {
        await handleFetch(`/chat/${requestId}`, {
          method: 'POST',
          body: JSON.stringify({ message: newMessage }),
          headers: { 'Content-Type': 'application/json' }
        });
      }
      setNewMessage('');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await fetchMessages(false);
    } catch (err) {
      alert(`Error sending message: ${err.message}`);
    } finally {
      setSending(false);
    }
  };

  const getBaseUrl = () => {
    if (typeof window !== 'undefined') {
      return process.env.NEXT_PUBLIC_API_URL ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api$/, '') : 'http://localhost:3000';
    }
    return '';
  };

  if (loading) {
    return (
      <div className="flex h-[500px] items-center justify-center bg-white border border-gray-200 rounded-2xl">
        <div className="w-6 h-6 border-2 border-[#0f172a]/20 border-t-[#0f172a] rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[500px] w-full bg-white border-0 overflow-hidden">
      
      {/* Header */}
      <div className="bg-gray-50 border-b border-gray-200 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
          <span className="font-extrabold text-[#0f172a] uppercase tracking-[1px] text-[13px]">Encrypted Channel</span>
        </div>
        <span className="text-[10px] text-gray-500 font-mono tracking-[2px]">SECURE</span>
      </div>

      {/* Messages Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 flex flex-col gap-4 custom-scrollbar">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-500 opacity-50">
            <span className="text-2xl mb-2">💬</span>
            <p className="text-[12px] uppercase tracking-wider">Start the negotiation</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.sender_id === currentUserId;
            return (
              <div key={msg.chat_id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-[85%]`}>
                <div className="flex items-end gap-2 mb-1">
                  <span className="text-[10px] text-gray-500 font-bold uppercase">
                    {isMe ? 'You' : `${msg.users?.first_name || 'Staff'} (${msg.users?.role || 'User'})`}
                  </span>
                  <span className="text-[9px] text-gray-500/50">
                    {new Date(msg.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div className={`p-4 rounded-2xl text-[14px] leading-relaxed shadow-sm flex flex-col gap-2 ${
                  isMe 
                    ? 'bg-[#0f172a] text-white rounded-tr-none' 
                    : 'bg-gray-50 border border-gray-100 text-gray-700 rounded-tl-none'
                }`}>
                  {msg.message_text && <span>{msg.message_text}</span>}
                  
                  {msg.message_attachments && msg.message_attachments.length > 0 && (
                    <div className="mt-2 flex flex-col gap-2">
                      {msg.message_attachments.map(att => {
                        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';
                        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : '';
                        const fileUrl = `${apiBase}/chat/attachments/${att.attachment_id}?token=${token}`;
                        const isImage = att.mime_type && att.mime_type.startsWith('image/');
                        const fileIcon = att.mime_type?.includes('pdf') ? '📄' :
                                         att.mime_type?.includes('word') ? '📝' :
                                         att.mime_type?.includes('sheet') || att.mime_type?.includes('excel') ? '📊' :
                                         att.mime_type?.includes('zip') ? '🗜️' :
                                         att.mime_type?.includes('text') ? '📃' : '📎';
                        return (
                          <div key={att.attachment_id}>
                            {isImage ? (
                              <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                                <img
                                  src={fileUrl}
                                  alt={att.file_name}
                                  className="max-w-[220px] max-h-[180px] rounded-lg object-cover border border-white/20 hover:opacity-90 transition-opacity cursor-pointer"
                                />
                                <span className="block text-[10px] mt-1 opacity-60 truncate max-w-[220px]">{att.file_name}</span>
                              </a>
                            ) : (
                              <a
                                href={fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`flex items-center gap-2 p-2 rounded-lg text-xs font-bold border transition-colors ${
                                  isMe ? 'bg-white/10 border-white/20 hover:bg-white/20 text-white' : 'bg-white border-gray-200 hover:bg-gray-100 text-blue-600'
                                }`}
                              >
                                <span>{fileIcon}</span>
                                <span className="truncate max-w-[150px]">{att.file_name}</span>
                              </a>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-gray-100 flex flex-col gap-2">
        {selectedFile && (
          <div className="flex items-center gap-2 text-xs font-bold text-[#0f172a] bg-gray-100 p-2 rounded-lg self-start max-w-full">
            {selectedFile.type.startsWith('image/') ? (
              <img src={URL.createObjectURL(selectedFile)} alt="preview" className="w-10 h-10 rounded object-cover shrink-0" />
            ) : (
              <span>📎</span>
            )}
            <span className="truncate max-w-[180px]">{selectedFile.name}</span>
            <button onClick={() => { setSelectedFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }} className="text-red-500 ml-2 hover:underline shrink-0">Remove</button>
          </div>
        )}
        <form onSubmit={handleSendMessage} className="flex gap-3 items-center">
          <input 
            type="file" 
            ref={fileInputRef}
            onChange={(e) => setSelectedFile(e.target.files[0])}
            className="hidden"
            id={`file-upload-${requestId}`}
            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.zip"
          />
          <label 
            htmlFor={`file-upload-${requestId}`}
            className="cursor-pointer p-4 bg-gray-50 border border-gray-200 text-gray-500 rounded-xl hover:bg-gray-100 transition-colors flex items-center justify-center"
            title="Attach a file (images, PDF, Word, Excel, text, ZIP)"
          >
            📎
          </label>

          <input 
            type="text" 
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type your message securely..."
            className="flex-1 bg-gray-50 border border-gray-200 text-[#0f172a] px-5 py-4 rounded-xl text-[14px] outline-none focus:border-[#0f172a] transition-colors"
          />
          <button 
            type="submit" 
            disabled={sending || (!newMessage.trim() && !selectedFile)}
            className="bg-[#0f172a] text-white px-6 py-4 rounded-xl font-bold uppercase tracking-wider disabled:opacity-50 hover:shadow-md transition-all"
          >
            {sending ? '...' : 'Send'}
          </button>
        </form>
      </div>
      
    </div>
  );
}
