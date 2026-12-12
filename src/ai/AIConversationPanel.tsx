import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useSanAI } from './SanAIProvider';
import {
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  X,
  Minimize2,
  Terminal,
  Compass
} from 'lucide-react';

export const AIConversationPanel: React.FC = () => {
  const {
    state,
    messages,
    isMuted,
    isExpanded,
    activeZoneId,
    sendMessage,
    toggleListening,
    toggleMute,
    toggleExpand,
    interruptSpeech
  } = useSanAI();

  const [inputVal, setInputVal] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (isExpanded) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isExpanded]);

  useEffect(() => {
    if (!isExpanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        toggleExpand();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isExpanded, toggleExpand]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim()) return;
    sendMessage(inputVal);
    setInputVal('');
  };

  const quickPrompts = [
    'Hey SAN',
    'Introduce Santhosh',
    'Start Guided Tour',
    'Show Skills',
    'Open Projects',
    'Explain LorryBook',
    'Show Education',
    'Go to Contact'
  ];

  return (
    <AnimatePresence>
      {isExpanded && (
        <motion.div
          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.95 }}
          transition={{ duration: 0.25 }}
          className="fixed bottom-4 right-4 z-50 w-[calc(100%-2rem)] sm:w-[420px] max-h-[580px] h-[82dvh] flex flex-col rounded-xl bg-[#F2F4F7] border border-[rgba(9,11,14,0.16)] shadow-[0_20px_50px_rgba(9,11,14,0.18)] overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label="SAN AI Interactive Assistant"
        >
          {/* Top Racing Red Accent Edge */}
          <div className="absolute top-0 left-0 right-0 h-[3px] bg-[#C62836]" />

          {/* Panel Header */}
          <div className="p-3.5 bg-[#DCE2E8] border-b border-[rgba(9,11,14,0.14)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#C62836] animate-pulse shadow-[0_0_8px_#C62836]" />
              <div>
                <span className="font-mono text-xs font-bold text-[#C62836] block">
                  SAN AI // COPILOT TELEMETRY
                </span>
                <span className="font-mono text-[10px] text-[#171B20] flex items-center gap-1 font-semibold">
                  <Compass className="w-2.5 h-2.5 text-[#C62836]" />
                  <span>ZONE: {activeZoneId.toUpperCase()}</span>
                </span>
              </div>
            </div>

            {/* Controls: Mute, Stop Speaking, Minimize, Close */}
            <div className="flex items-center gap-1.5 text-[#090B0E]">
              {state === 'speaking' && (
                <button
                  type="button"
                  onClick={interruptSpeech}
                  className="px-2 py-1 rounded text-[10px] font-mono bg-[#C62836] text-white hover:bg-[#A61F2B] active:scale-[0.96] flex items-center gap-1 font-bold transition-colors"
                  title="Stop speaking"
                  aria-label="Stop speech playback"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                  <span>HALT</span>
                </button>
              )}

              <button
                type="button"
                onClick={toggleMute}
                aria-pressed={!isMuted}
                className="min-w-[32px] min-h-[32px] flex items-center justify-center hover:text-[#C62836] hover:bg-[#C9D0D8] rounded-md transition-colors active:scale-[0.96]"
                title={isMuted ? 'Unmute voice synthesis' : 'Mute voice synthesis'}
                aria-label={isMuted ? 'Unmute voice' : 'Mute voice'}
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#C62836]" />}
              </button>

              <button
                type="button"
                onClick={toggleExpand}
                className="min-w-[32px] min-h-[32px] flex items-center justify-center hover:text-[#090B0E] hover:bg-[#C9D0D8] rounded-md transition-colors active:scale-[0.96]"
                title="Minimize assistant window"
                aria-label="Minimize"
              >
                <Minimize2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={toggleExpand}
                className="min-w-[32px] min-h-[32px] flex items-center justify-center hover:text-white hover:bg-[#C62836] rounded-md transition-colors active:scale-[0.96]"
                title="Close assistant window"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Scroll Area */}
          <div className="flex-1 p-4 overflow-y-auto overscroll-contain space-y-3 font-sans text-xs custom-scrollbar bg-[#F2F4F7]">
            {messages.map((m) => {
              const isAi = m.sender === 'san-ai';
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isAi ? 'items-start' : 'items-end'}`}
                >
                  <div className="flex items-center gap-1.5 mb-1 text-[9px] font-mono text-[#626C78] font-semibold">
                    <span>{isAi ? 'SAN AI' : 'VISITOR'}</span>
                    <span>·</span>
                    <span>{m.timestamp}</span>
                  </div>

                  <div
                    className={`p-3 rounded-xl max-w-[85%] leading-relaxed ${
                      isAi
                        ? 'bg-[#DCE2E8] border border-[rgba(9,11,14,0.10)] text-[#090B0E]'
                        : 'bg-[#171B20] text-white shadow-xs'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              );
            })}

            {state === 'processing' && (
              <div className="flex items-center gap-2 text-xs font-mono text-[#C62836] p-2 bg-[#DCE2E8] border border-[rgba(9,11,14,0.12)] rounded">
                <span className="w-2 h-2 rounded-full bg-[#C62836] animate-ping" />
                <span>Processing query against verified knowledge base...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Command Chips */}
          <div className="px-3 py-2 bg-[#DCE2E8] border-t border-[rgba(9,11,14,0.12)] flex items-center gap-1.5 overflow-x-auto select-none">
            {quickPrompts.map((prompt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => sendMessage(prompt)}
                className="px-2.5 py-1.5 whitespace-nowrap rounded-md bg-[#F2F4F7] border border-[rgba(9,11,14,0.14)] hover:border-[#C62836] hover:text-[#C62836] active:scale-[0.96] text-[10px] font-mono text-[#090B0E] font-semibold transition-colors shadow-xs"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input & Voice Controls */}
          <form onSubmit={handleSend} className="p-3 bg-[#DCE2E8] border-t border-[rgba(9,11,14,0.14)] flex items-center gap-2">
            <button
              type="button"
              onClick={toggleListening}
              aria-pressed={state === 'listening'}
              className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border transition-colors active:scale-[0.96] ${
                state === 'listening'
                  ? 'bg-[#C62836] text-white border-[#9B1C28]'
                  : 'bg-[#F2F4F7] border-[rgba(9,11,14,0.14)] text-[#090B0E] hover:text-[#C62836] hover:border-[#C62836]'
              }`}
              title="Click to speak (voice command)"
              aria-label="Toggle voice input"
            >
              {state === 'listening' ? <Mic className="w-4 h-4 animate-pulse text-white" /> : <MicOff className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder={state === 'listening' ? 'Listening to speech...' : 'Ask SAN AI about Santhosh...'}
              aria-label="Ask SAN AI about Santhosh"
              className="flex-1 min-h-[40px] px-3 bg-[#F2F4F7] border border-[rgba(9,11,14,0.16)] rounded-lg text-base sm:text-xs font-sans text-[#090B0E] placeholder:text-[#626C78]"
            />

            <button
              type="submit"
              disabled={!inputVal.trim()}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center bg-[#C62836] text-white rounded-lg disabled:opacity-40 disabled:pointer-events-none hover:bg-[#A61F2B] active:scale-[0.96] font-bold transition-colors border border-[#9B1C28]"
              aria-label="Send message"
            >
              <Send className="w-4 h-4 text-white" />
            </button>
          </form>

          {/* Footer Telemetry Bar */}
          <div className="px-3 py-1.5 bg-[#DCE2E8] text-[9px] font-mono text-[#171B20] flex items-center justify-between border-t border-[rgba(9,11,14,0.10)]">
            <span className="flex items-center gap-1 font-semibold">
              <Terminal className="w-2.5 h-2.5 text-[#C62836]" />
              <span>LOCAL KNOWLEDGE ENGINE // NO DATA EXPOSURE</span>
            </span>
            <span className="font-semibold">VERIFIED DATA</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
