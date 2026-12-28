import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useSanAI } from './SanAIProvider';

export interface AICoreProps {
  size?: number; // default 96
  className?: string;
  compact?: boolean; // optional compact mode without wide status pill
}

export const AICore: React.FC<AICoreProps> = ({ size = 96, className = '', compact = false }) => {
  const { state, isExpanded, toggleExpand } = useSanAI();
  const shouldReduceMotion = useReducedMotion();

  const themeColors = {
    idle: { primary: '#C62836', glow: 'rgba(198, 40, 54, 0.45)', status: 'ONLINE // TELEMETRY_CORE' },
    listening: { primary: '#D93B49', glow: 'rgba(217, 59, 73, 0.65)', status: 'LISTENING // AUDIO_IN' },
    processing: { primary: '#C9D0D8', glow: 'rgba(201, 208, 216, 0.5)', status: 'PROCESSING // TELEMETRY' },
    speaking: { primary: '#D93B49', glow: 'rgba(217, 59, 73, 0.75)', status: 'TRANSMITTING // SPEECH_OUT' },
    navigation: { primary: '#C62836', glow: 'rgba(198, 40, 54, 0.65)', status: 'ROUTING // SECTOR_LOCK' },
    error: { primary: '#9B1C28', glow: 'rgba(155, 28, 40, 0.8)', status: 'ALERT // ANOMALY' }
  }[state];

  const waveformBars = [12, 24, 18, 30, 22, 14, 28, 16];

  return (
    <button
      type="button"
      onClick={toggleExpand}
      style={{ width: size, height: size }}
      className={`relative flex items-center justify-center cursor-pointer select-none group rounded-full bg-transparent border-0 p-0 active:scale-[0.96] transition-transform ${className}`}
      aria-label="Toggle SAN AI Assistant Interface"
      aria-expanded={isExpanded}
      title="Click to open SAN AI Assistant"
    >
      {/* 1. Ambient Background Glow Aura */}
      <div
        className="absolute inset-0 rounded-full blur-xl opacity-50 group-hover:opacity-85 transition-opacity"
        style={{ backgroundColor: themeColors.glow }}
      />

      {/* 2. Outer Concentric Telemetry Ring */}
      <svg
        viewBox="0 0 120 120"
        className={`absolute inset-0 w-full h-full ${
          shouldReduceMotion ? '' : 'animate-[spin_16s_linear_infinite]'
        }`}
      >
        <circle
          cx="60"
          cy="60"
          r="56"
          fill="none"
          stroke={themeColors.primary}
          strokeWidth="1.2"
          strokeDasharray="6 10"
          opacity="0.5"
        />
        <circle
          cx="60"
          cy="60"
          r="51"
          fill="none"
          stroke={themeColors.primary}
          strokeWidth="2"
          strokeDasharray="30 18 12 18"
        />
      </svg>

      {/* 3. Middle Counter-Rotating Ring */}
      <svg
        viewBox="0 0 120 120"
        className={`absolute inset-0 w-full h-full ${
          shouldReduceMotion ? '' : 'animate-[spin_10s_linear_infinite_reverse]'
        }`}
      >
        <circle
          cx="60"
          cy="60"
          r="42"
          fill="none"
          stroke={themeColors.primary}
          strokeWidth="1"
          strokeDasharray="3 6"
          opacity="0.8"
        />
        {/* Tick marks */}
        <line x1="60" y1="14" x2="60" y2="19" stroke={themeColors.primary} strokeWidth="2" />
        <line x1="60" y1="101" x2="60" y2="106" stroke={themeColors.primary} strokeWidth="2" />
        <line x1="14" y1="60" x2="19" y2="60" stroke={themeColors.primary} strokeWidth="2" />
        <line x1="101" y1="60" x2="106" y2="60" stroke={themeColors.primary} strokeWidth="2" />
      </svg>

      {/* 4. Active Sound Waveform (Animates during speaking/listening) */}
      {(state === 'speaking' || state === 'listening') && (
        <div className="absolute inset-0 flex items-center justify-center gap-0.5 pointer-events-none z-10">
          {waveformBars.map((h, i) => (
            <motion.div
              key={i}
              className="w-0.5 rounded-full"
              style={{ backgroundColor: themeColors.primary }}
              animate={
                shouldReduceMotion
                  ? undefined
                  : {
                      height: [h * 0.4, h, h * 0.4]
                    }
              }
              transition={{
                duration: 0.5 + (i % 3) * 0.15,
                repeat: Infinity,
                ease: 'easeInOut'
              }}
            />
          ))}
        </div>
      )}

      {/* 5. Central High-Energy Core Orb */}
      <motion.div
        animate={
          shouldReduceMotion
            ? undefined
            : {
                scale: state === 'speaking' || state === 'listening' ? [1, 1.12, 1] : [1, 1.04, 1]
              }
        }
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          width: size * 0.42,
          height: size * 0.42,
          backgroundColor: themeColors.primary,
          boxShadow: `0 0 20px ${themeColors.primary}`
        }}
        className="rounded-full flex flex-col items-center justify-center text-white font-mono font-extrabold text-[10px] tracking-wider z-20"
      >
        <span>SAN</span>
      </motion.div>

      {/* Status Pill Tag Underneath when not expanded (right-aligned to stay inside viewport at all widths) */}
      {!isExpanded && !compact && (
        <div className="absolute -bottom-5 right-0 whitespace-nowrap px-2 py-0.5 rounded bg-[#F2F4F7] border border-[rgba(9,11,14,0.16)] font-mono text-[9px] text-[#090B0E] font-bold shadow-sm">
          {themeColors.status}
        </div>
      )}
    </button>
  );
};
