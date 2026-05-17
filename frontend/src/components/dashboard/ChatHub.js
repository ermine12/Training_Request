import React, { useState, useEffect, useRef } from 'react';
import { handleFetch } from '@/lib/api';

export default function ChatHub({ requestId, currentUserId }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef(null);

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
      fetchMessages(false);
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
    if (!newMessage.trim()) return;

    setSending(true);
    try {
      await handleFetch(`/chat/${requestId}`, {
        method: 'POST',
        body: JSON.stringify({ message: newMessage }),
        headers: { 'Content-Type': 'application/json' }
      });
      setNewMessage('');
      await fetchMessages(false);
    } catch (err) {
      alert(`Error sending message: ${err.message}`);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex w-full h-[400px] items-center justify-center">
        <div className="w-8 h-8 border-[3px] border-white/10 border-t-[#E9ED2B] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[500px] bg-[#0F0F11] border border-white/10 rounded-2xl overflow-hidden">
      
      {/* Header */}
      <div className="bg-[#1A1A1D] border-b border-white/10 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
          <span className="font-extrabold text-white uppercase tracking-[1px] text-[13px]">Encrypted Channel</span>
        </div>
        <span className="text-[10px] text-[#8E8E93] font-mono tracking-[2px]">SECURE</span>
      </div>

      {/* Messages Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 flex flex-col gap-4 custom-scrollbar">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-[#8E8E93] opacity-50">
            <span className="text-2xl mb-2">💬</span>
            <p className="text-[12px] uppercase tracking-wider">Start the negotiation</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.sender_id === currentUserId;
            return (
              <div key={msg.chat_id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-[85%]`}>
                <div className="flex items-end gap-2 mb-1">
                  <span className="text-[10px] text-[#8E8E93] font-bold uppercase">
                    {isMe ? 'You' : `${msg.users.first_name} (${msg.users.role})`}
                  </span>
                  <span className="text-[9px] text-[#8E8E93]/50">
                    {new Date(msg.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div className={`p-4 rounded-2xl text-[14px] leading-relaxed shadow-sm ${
                  isMe 
                    ? 'bg-[#E9ED2B] text-black rounded-tr-none' 
                    : 'bg-[#1C1D24] border border-white/5 text-white/90 rounded-tl-none'
                }`}>
                  {msg.message_text}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 bg-[#111114] border-t border-white/5">
        <form onSubmit={handleSendMessage} className="flex gap-3">
          <input 
            type="text" 
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type your message securely..."
            className="flex-1 bg-[#1A1A1D] border border-white/10 text-white px-5 py-4 rounded-xl text-[14px] outline-none focus:border-[#E9ED2B] transition-colors"
          />
          <button 
            type="submit" 
            disabled={sending || !newMessage.trim()}
            className="bg-[#E9ED2B] text-black px-6 py-4 rounded-xl font-bold uppercase tracking-wider disabled:opacity-50 hover:shadow-[0_0_15px_rgba(233,237,43,0.3)] transition-all"
          >
            {sending ? '...' : 'Send'}
          </button>
        </form>
      </div>
      
    </div>
  );
}
