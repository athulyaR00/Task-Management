
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import '../index.css';
import ChatWidget from './ChatWidget';

const RealisticRobot = ({ user }) => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleToggle = () => setIsOpen(prev => !prev);
    window.addEventListener('toggle-ai-chat', handleToggle);
    return () => window.removeEventListener('toggle-ai-chat', handleToggle);
  }, []);

  const toggleChat = () => {
    setIsOpen(!isOpen);
  };

  return createPortal(
    <>
      {isOpen && <ChatWidget user={user} onClose={() => setIsOpen(false)} />}
      
      <div className="robot-container" onClick={toggleChat} title="Click to chat with AI">
        {!isOpen && (
            <div className="robot-greeting">
            Hi 👋
            </div>
        )}
        
        <div className="robot-body animate-float">
          <svg
            width="100"
            height="120"
            viewBox="0 0 200 240"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{ filter: 'drop-shadow(0px 10px 20px rgba(0,0,0,0.15))' }}
          >
            <defs>
              <linearGradient id="bodyWhite" x1="100" y1="0" x2="100" y2="240" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#e2e8f0" />
              </linearGradient>
              <linearGradient id="visorBlack" x1="100" y1="50" x2="100" y2="110" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="100%" stopColor="#0f172a" />
              </linearGradient>
              <radialGradient id="eyeGlowWhite" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.5" />
              </radialGradient>
              <linearGradient id="earYellow" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="100%" stopColor="#eab308" />
              </linearGradient>
            </defs>

            {/* --- Legs --- */}
            <path d="M85 180 L85 215 L95 215 L95 180 Z" fill="#cbd5e1" />
            <path d="M115 180 L115 215 L125 215 L125 180 Z" fill="#cbd5e1" />

            {/* --- Feet --- */}
            <path d="M80 215 H100 A5 5 0 0 1 95 225 H85 A5 5 0 0 1 80 215 Z" fill="#ffffff" stroke="#94a3b8" strokeWidth="1" />
            <path d="M110 215 H130 A5 5 0 0 1 125 225 H115 A5 5 0 0 1 110 215 Z" fill="#ffffff" stroke="#94a3b8" strokeWidth="1" />

            {/* --- Arms --- */}
            {/* Left Arm (Down) */}
            <path d="M60 140 Q 50 160 55 180" stroke="#ffffff" strokeWidth="12" strokeLinecap="round" fill="none" />
            <path d="M60 140 Q 50 160 55 180" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.5" />
            
            {/* Right Arm (Waving) */}
            <g>
                <path d="M140 140 Q 160 120 155 90" stroke="#ffffff" strokeWidth="12" strokeLinecap="round" fill="none" />
                 <circle cx="155" cy="90" r="8" fill="#ffffff" />
                 <animateTransform attributeName="transform" type="rotate" values="0 140 140; 10 140 140; 0 140 140" dur="2s" repeatCount="indefinite" />
            </g>

            {/* --- Body --- */}
            <rect x="70" y="130" width="60" height="60" rx="20" fill="url(#bodyWhite)" />
            
            {/* Neck */}
            <rect x="90" y="115" width="20" height="20" fill="#94a3b8" />

            {/* --- Head --- */}
            {/* Main Head Sphere */}
            <circle cx="100" cy="70" r="50" fill="url(#bodyWhite)" />
            
            {/* Ears (Yellow Headphones) */}
            <circle cx="48" cy="70" r="12" fill="url(#earYellow)" />
            <circle cx="152" cy="70" r="12" fill="url(#earYellow)" />
            
            {/* Visor (Black Face Screen) */}
            <rect x="65" y="50" width="70" height="45" rx="15" fill="url(#visorBlack)" />

            {/* Eyes */}
            <ellipse cx="85" cy="72" rx="8" ry="10" fill="#ffffff">
              <animate attributeName="ry" values="10; 1; 10" dur="4s" repeatCount="indefinite" />
            </ellipse>
            <ellipse cx="115" cy="72" rx="8" ry="10" fill="#ffffff">
               <animate attributeName="ry" values="10; 1; 10" dur="4s" repeatCount="indefinite" />
            </ellipse>

            {/* Eye Glow */}
            <circle cx="85" cy="72" r="12" fill="url(#eyeGlowWhite)" opacity="0.3">
               <animate attributeName="opacity" values="0.2;0.5;0.2" dur="2s" repeatCount="indefinite" />
            </circle>
            <circle cx="115" cy="72" r="12" fill="url(#eyeGlowWhite)" opacity="0.3">
               <animate attributeName="opacity" values="0.2;0.5;0.2" dur="2s" repeatCount="indefinite" />
            </circle>

            {/* Reflection Shine */}
            <path d="M80 35 Q 100 25 120 35" stroke="white" strokeWidth="3" opacity="0.5" strokeLinecap="round" />

          </svg>
        </div>
      </div>
    </>,
    document.body
  );
};

export default RealisticRobot;
