import React, { useState, useEffect, useRef } from 'react';
import { Send, X, Paperclip, ArrowLeft } from 'lucide-react';
import { API_URL } from './config';

const RobotAvatar = ({ size = "md", className = "" }) => {
  const sizeClasses = size === "lg" ? "w-32 h-32" : size === "sm" ? "w-8 h-8" : "w-10 h-10";
  
  return (
    <div className={`${sizeClasses} ${className} relative flex items-center justify-center`}>
       <div className={`relative w-full h-full animate-float`}>
          {/* Robot Head */}
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-lg">
             {/* Antenna */}
             <line x1="50" y1="15" x2="50" y2="5" stroke="#3b82f6" strokeWidth="4" />
             <circle cx="50" cy="5" r="5" fill="#ef4444" className="animate-pulse" />
             
             {/* Face */}
             <rect x="20" y="20" width="60" height="50" rx="15" fill="#fff" stroke="#3b82f6" strokeWidth="4" />
             
             {/* Screen/Face BG */}
             <rect x="28" y="30" width="44" height="30" rx="8" fill="#e0f2fe" />
             
             {/* Eyes */}
             <g className="animate-blink">
                <circle cx="38" cy="45" r="4" fill="#1e40af" />
                <circle cx="62" cy="45" r="4" fill="#1e40af" />
             </g>
             
             {/* Mouth (Smile) */}
             <path d="M 40 55 Q 50 62 60 55" fill="none" stroke="#1e40af" strokeWidth="3" strokeLinecap="round" />
             
             {/* Ears */}
             <rect x="12" y="35" width="8" height="20" rx="2" fill="#93c5fd" />
             <rect x="80" y="35" width="8" height="20" rx="2" fill="#93c5fd" />
          </svg>
       </div>
    </div>
  );
};

export default function AIChatbot({ user, setPage }) {
  const [view, setView] = useState('welcome'); // 'welcome' | 'chat'
  const [messages, setMessages] = useState([
    { role: 'ai', text: 'Hello! I am Nexora, your professional assistant.', time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
    { role: 'ai', text: 'How can I assist you with your project management today?', time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom
  useEffect(() => {
    if (view === 'chat') {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, view]);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (!user) {
        setMessages(prev => [...prev, 
          { role: 'user', text: input, time: currentTime }, 
          { role: 'ai', text: "Please log in to chat with the assistant.", time: currentTime }
        ]);
        setInput('');
        return;
    }

    const userMessage = { role: 'user', text: input, time: currentTime };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id, message: input }),
      });

      if (!response.ok) {
        const errorText = await response.text(); 
        throw new Error(`Server error: ${response.status} ${errorText}`);
      }
      
      const data = await response.json();
      setMessages(prev => [...prev, { role: 'ai', text: data.response, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
    } catch (error) {
      console.error('Chat Error:', error);
      setMessages(prev => [...prev, { role: 'ai', text: `Connection failed: ${error.message}`, time: currentTime }]);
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
    <div className="flex flex-col h-screen bg-slate-50 font-sans">
      <style>
          {`
             @keyframes fadeInUp {
               from { opacity: 0; transform: translateY(20px); }
               to { opacity: 1; transform: translateY(0); }
             }
             @keyframes float {
                0% { transform: translateY(0px); }
                50% { transform: translateY(-10px); }
                100% { transform: translateY(0px); }
             }
             @keyframes blink {
                0%, 90%, 100% { transform: scaleY(1); }
                95% { transform: scaleY(0.1); }
             }
             @keyframes pulse-glow {
                0% { box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.4); }
                70% { box-shadow: 0 0 0 10px rgba(59, 130, 246, 0); }
                100% { box-shadow: 0 0 0 0 rgba(59, 130, 246, 0); }
             }
             .animate-fade-in-up {
               animation: fadeInUp 0.3s ease-out forwards;
             }
             .animate-float {
                animation: float 3s ease-in-out infinite;
             }
             .animate-blink {
                animation: blink 4s infinite;
                transform-origin: center;
             }
             .custom-scrollbar::-webkit-scrollbar { width: 6px; }
             .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
             .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
             .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
          `}
      </style>

      {/* Robot Avatar Component */}
      {/* Defined inline for simplicity in this file */}
      {/* We will use this component in the header and welcome screen */}


      {/* Header - Professional Dark Blue */}
      {view === 'chat' && (
      <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between shadow-md z-10">
        <div className="flex items-center gap-4">
            <button onClick={() => setView('welcome')} className="text-slate-300 hover:text-white transition-colors">
                <ArrowLeft size={24} />
            </button>
            <div className="flex items-center gap-3">
                <div className="relative">
                    <RobotAvatar />
                    <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-slate-900"></div>
                </div>
                <div>
                    <h3 className="font-semibold text-base leading-tight">Nexora Assistant</h3>
                    <span className="text-xs text-slate-400">ProManage AI</span>
                </div>
            </div>
        </div>
        <div className="flex items-center gap-4">
            <button 
              onClick={() => setPage && setPage('home')} 
              className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm transition-colors flex items-center gap-2"
            >
                <X size={16} />
                <span>Exit Chat</span>
            </button>
        </div>
      </div>
      )}

      {/* Welcome View */}
      {view === 'welcome' && (
        <div className="flex-1 flex flex-col items-center justify-center bg-white p-8 text-center relative max-w-2xl mx-auto w-full my-8 rounded-2xl shadow-sm border border-slate-100">
           <button 
             onClick={() => setPage && setPage('home')} 
             className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 transition-colors flex items-center gap-1"
           >
             <span className="text-sm font-medium">Exit</span>
             <X size={24} />
           </button>

           <div className="mb-8 flex justify-center">
              <RobotAvatar size="lg" />
           </div>

           <h2 className="text-3xl font-bold text-slate-800 mb-4">Welcome to ProManage Chat</h2>
           <p className="text-slate-500 text-lg mb-10 leading-relaxed max-w-md mx-auto">
             I'm Nexora, your AI assistant. I can help you track tasks, manage projects, and answer your questions efficiently.
           </p>

           <button 
             onClick={() => setView('chat')}
             className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-lg py-4 px-12 rounded-xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-3 transform hover:-translate-y-1"
           >
             <span>Start Conversation</span>
             <Send size={20} />
           </button>
           
           <div className="mt-12 pt-8 border-t border-slate-100 w-full">
              <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Powered by Gemini AI</p>
           </div>
        </div>
      )}

      {/* Chat Area */}
      {view === 'chat' && (
      <div className="flex-1 flex flex-col max-w-4xl mx-auto w-full bg-white shadow-xl my-4 rounded-xl overflow-hidden border border-slate-200">
      
      <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50 custom-scrollbar">
        
        <div className="flex justify-center my-4">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest bg-slate-200/50 px-4 py-1.5 rounded-full">Today</span>
        </div>

        {messages.map((msg, idx) => (
          <div 
            key={idx} 
            className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in-up`}
            style={{ animationDelay: `${idx * 0.05}s` }}
          >
            {msg.role !== 'user' && (
               <RobotAvatar className="mr-3 flex-shrink-0 self-start mt-1" />
            )}

            <div 
              className={`relative max-w-[75%] px-6 py-4 text-base shadow-sm ${
                msg.role === 'user' 
                  ? 'bg-blue-600 text-white rounded-2xl rounded-tr-sm' 
                  : 'bg-white text-slate-700 rounded-2xl rounded-tl-sm border border-slate-200' 
              }`}
            >
              <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
              <span className={`text-xs block mt-2 ${msg.role === 'user' ? 'text-blue-200' : 'text-slate-400'}`}>
                {msg.time}
              </span>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex w-full justify-start items-start animate-pulse">
             <div className="w-10 h-10 rounded-full bg-slate-200 mr-3 flex-shrink-0 mt-1"></div>
             <div className="bg-white px-6 py-4 rounded-2xl rounded-tl-sm shadow-sm border border-slate-200 flex items-center gap-1.5">
                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
             </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="bg-white p-6 border-t border-slate-100">
        <div className="flex items-center gap-4">
            <div className="flex-1 bg-slate-50 rounded-xl border border-slate-200 px-6 py-4 flex items-center gap-3 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 transition-all">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Type your message..."
                    className="flex-1 bg-transparent text-slate-700 placeholder-slate-400 text-base outline-none"
                />
                <button className="text-slate-400 hover:text-slate-600 transition-colors">
                    <Paperclip size={20} />
                </button>
            </div>
            
            <button 
                onClick={sendMessage}
                disabled={!input.trim()}
                className={`p-4 rounded-xl shadow-md transition-all duration-200 flex items-center justify-center flex-shrink-0 ${
                    input.trim() 
                    ? 'bg-blue-600 text-white hover:bg-blue-700 active:scale-95' 
                    : 'bg-slate-100 text-slate-300'
                }`}
            >
                <Send size={24} />
            </button>
        </div>
      </div>
      </div>
      )}
    </div>
  );
}
