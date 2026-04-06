import React, { useState, useEffect, useRef } from 'react';
import { Send, X } from 'lucide-react';
import { API_URL } from '../config';

const ChatWidget = ({ onClose, user }) => {
  const getInitialGreeting = () => {
    const role = user?.role?.toLowerCase();
    if (role === 'admin') return "Hello Admin. I can help with system monitoring, reports, and critical issues.";
    if (role === 'manager') return "Hello Manager. I can assist with your projects, team performance, and deadlines.";
    if (role === 'customer') return "Hello! I can help you track your project progress and support tickets.";
    if (role === 'member') return "Hi! I can help you with your assigned tasks and deadlines.";
    return 'Hi! I am Nexora. How can I help you today?';
  };

  const [messages, setMessages] = useState([
    { role: 'ai', text: getInitialGreeting(), time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMessage = { role: 'user', text: input, time: currentTime };
    
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
        // Use user prop if available, fallback to localStorage
        const storedUser = JSON.parse(localStorage.getItem('user_info') || '{}');
        const finalUser = user || storedUser;
        const userId = Number(finalUser.id) || 0;

        const response = await fetch(`${API_URL}/ai/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: userId, message: input }),
        });

        if (!response.ok) {
            throw new Error('Failed to get response');
        }
      
        const data = await response.json();
        setMessages(prev => [...prev, { role: 'ai', text: data.response, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
    } catch (error) {
        console.error('Chat Error:', error);
        setMessages(prev => [...prev, { role: 'ai', text: "I'm having trouble connecting right now. Please try again later.", time: currentTime }]);
    } finally {
        setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="chat-widget" style={{
        position: 'fixed',
        bottom: '8rem', // Above the robot
        right: '2rem',
        width: '350px',
        height: '500px',
        backgroundColor: 'white',
        borderRadius: '16px',
        boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 10000,
        border: '1px solid #e2e8f0',
        overflow: 'hidden',
        animation: 'popIn 0.3s ease-out forwards'
    }}>
      {/* Header */}
      <div style={{
          padding: '1rem',
          background: '#0f172a',
          color: 'white',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
      }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '8px', height: '8px', background: '#22d3ee', borderRadius: '50%', boxShadow: '0 0 10px #22d3ee' }}></div>
              <span style={{ fontWeight: '600' }}>Nexora AI</span>
          </div>
          <button onClick={onClose} style={{ color: '#94a3b8', background: 'none', border: 'none', cursor: 'pointer' }}>
              <X size={20} />
          </button>
      </div>

      {/* Messages Area */}
      <div style={{
          flex: 1,
          padding: '1rem',
          overflowY: 'auto',
          background: '#f8fafc',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem'
      }}>
          {messages.map((msg, index) => (
              <div key={index} style={{
                  alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '80%',
                  background: msg.role === 'user' ? '#0f766e' : 'white',
                  color: msg.role === 'user' ? 'white' : '#1e293b',
                  padding: '0.8rem 1rem',
                  borderRadius: '12px',
                  borderBottomRightRadius: msg.role === 'user' ? '2px' : '12px',
                  borderBottomLeftRadius: msg.role === 'ai' ? '2px' : '12px',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                  fontSize: '0.95rem',
                  lineHeight: '1.5'
              }}>
                  {msg.text}
              </div>
          ))}
          {loading && (
              <div style={{ alignSelf: 'flex-start', background: 'white', padding: '0.8rem 1rem', borderRadius: '12px', color: '#64748b', fontSize: '0.9rem' }}>
                  Thinking...
              </div>
          )}
          <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div style={{
          padding: '1rem',
          background: 'white',
          borderTop: '1px solid #e2e8f0',
          display: 'flex',
          gap: '10px'
      }}>
          <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type a message..."
              style={{
                  flex: 1,
                  padding: '0.8rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  outline: 'none',
                  fontSize: '0.95rem'
              }}
          />
          <button 
            onClick={sendMessage}
            disabled={!input.trim()}
            style={{
                background: '#0f766e',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                width: '40px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                opacity: input.trim() ? 1 : 0.6
            }}
          >
              <Send size={18} />
          </button>
      </div>
    </div>
  );
};

export default ChatWidget;
