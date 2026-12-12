import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useHighwayState } from './HighwayStateContext';
import { HighwayNavigationUI } from './HighwayNavigationUI';
import { getSectionByIndex } from './HighwaySections';
import { Volume2, VolumeX, Globe, Pause, Play, Clapperboard, MousePointerClick, X, ExternalLink, Layers } from 'lucide-react';

const ProjectShowcaseModal = lazy(() =>
  import('./ProjectShowcaseModal').then((m) => ({ default: m.ProjectShowcaseModal }))
);

export interface HighwayHUDProps {
  onReturnToUniverse?: () => void;
}

export const HighwayHUD: React.FC<HighwayHUDProps> = ({ onReturnToUniverse }) => {
  const {
    isMuted,
    toggleMute,
    isJourneyPaused,
    toggleJourneyPause,
    experienceMode,
    setExperienceMode,
    currentSection,
    isTransitioning,
    inspectedSectionIndex,
    selectBillboardByKM,
    closeInspector
  } = useHighwayState();
  const [openingComplete, setOpeningComplete] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('skipIntro') === 'true';
    }
    return false;
  });

  const inspectedSection = inspectedSectionIndex !== null ? getSectionByIndex(inspectedSectionIndex) : null;
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (inspectedSection) {
      lastFocusedRef.current = document.activeElement as HTMLElement | null;
      const t = window.setTimeout(() => closeBtnRef.current?.focus(), 40);
      return () => window.clearTimeout(t);
    } else if (lastFocusedRef.current) {
      lastFocusedRef.current.focus();
      lastFocusedRef.current = null;
    }
  }, [inspectedSection]);

  useEffect(() => {
    if (openingComplete) return;
    const timer = window.setTimeout(() => setOpeningComplete(true), 2400);
    return () => window.clearTimeout(timer);
  }, [openingComplete]);


  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-3 sm:p-6 select-none font-sans">
      <AnimatePresence>
        {!openingComplete && (
          <motion.div
            onClick={() => setOpeningComplete(true)}
            className="pointer-events-auto cursor-pointer absolute inset-0 z-[60] flex items-center justify-center bg-[#090B0E]"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            title="Click or tap to skip intro"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: [0, 1, 1, 0], scale: [0.96, 1, 1, 1.02] }}
              transition={{ duration: 2.2, times: [0, 0.25, 0.75, 1], ease: 'easeInOut' }}
              className="text-center px-6"
            >
              <div className="inline-block px-3 py-1 rounded bg-[#C62836] text-[10px] sm:text-xs font-mono font-bold tracking-[0.35em] text-white uppercase">
                A personal journey
              </div>
              <div className="mt-3 text-xl sm:text-3xl font-black tracking-[0.18em] text-[#F2F4F7] uppercase">The Road of Santhosh</div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. MINIMAL TOP AUTOMOTIVE HEADER (Solid Opaque Surfaces) */}
      <header className="flex items-center justify-between gap-2 sm:gap-3 w-full shrink-0">
        {/* Top-Left: Clean Motorsport Telemetry Branding & Sequential Mode Pill */}
        <div className="pointer-events-auto flex items-center gap-2 px-3 py-2 sm:px-3.5 rounded-xl bg-[#F2F4F7] border border-[rgba(9,11,14,0.16)] shadow-sm">
          <div className="w-2 h-2 rounded-full bg-[#C62836] shadow-[0_0_8px_#C62836]" aria-hidden="true" />
          <span className="text-[#090B0E] font-mono font-black text-xs sm:text-sm tracking-wider">
            THE ROAD OF SANTHOSH
          </span>
          <span className="hidden sm:inline-block text-[10px] font-mono px-2 py-0.5 rounded bg-[#C62836] text-white font-bold">
            {experienceMode === 'interactive' ? 'INTERACTIVE' : 'SEQUENTIAL VIEW'}
          </span>
        </div>

        {/* Top-Right: Mode Toggle, Pause, Sound Toggle & Universe Home */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setExperienceMode(experienceMode === 'cinematic' ? 'interactive' : 'cinematic')}
            className={`sm:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border transition-colors active:scale-[0.96] shadow-sm ${
              experienceMode === 'interactive'
                ? 'bg-[#090B0E] border-[#090B0E] text-white'
                : 'border-[rgba(9,11,14,0.16)] bg-[#F2F4F7] text-[#090B0E] hover:border-[#C62836]'
            }`}
            title={`Switch to ${experienceMode === 'cinematic' ? 'Interactive' : 'Cinematic'} mode`}
            aria-label={`Switch to ${experienceMode === 'cinematic' ? 'Interactive' : 'Cinematic'} mode`}
            aria-pressed={experienceMode === 'interactive'}
          >
            {experienceMode === 'interactive' ? (
              <MousePointerClick className="w-4 h-4 text-[#C62836]" />
            ) : (
              <Clapperboard className="w-4 h-4 text-[#C62836]" />
            )}
          </button>

          <div className="hidden sm:flex items-center rounded-xl border border-[rgba(9,11,14,0.16)] bg-[#F2F4F7] p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setExperienceMode('cinematic')}
              className={`h-8 px-3 rounded-lg text-[10px] font-mono font-bold uppercase flex items-center gap-1.5 transition-colors active:scale-[0.96] ${
                experienceMode === 'cinematic'
                  ? 'bg-[#090B0E] text-white'
                  : 'text-[#171B20] hover:bg-[#DCE2E8] hover:text-[#090B0E]'
              }`}
              aria-pressed={experienceMode === 'cinematic'}
            >
              <Clapperboard className="w-3.5 h-3.5" aria-hidden="true" /> Cinematic
            </button>
            <button
              type="button"
              onClick={() => setExperienceMode('interactive')}
              className={`h-8 px-3 rounded-lg text-[10px] font-mono font-bold uppercase transition-colors active:scale-[0.96] ${
                experienceMode === 'interactive'
                  ? 'bg-[#090B0E] text-white'
                  : 'text-[#171B20] hover:bg-[#DCE2E8] hover:text-[#090B0E]'
              }`}
              aria-pressed={experienceMode === 'interactive'}
            >
              Interactive
            </button>
          </div>

          {experienceMode === 'cinematic' && (
            <button
              type="button"
              onClick={toggleJourneyPause}
              aria-pressed={isJourneyPaused}
              className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border transition-colors active:scale-[0.96] shadow-sm ${
                isJourneyPaused
                  ? 'bg-[#C62836] border-[#9B1C28] text-white hover:bg-[#A61F2B]'
                  : 'border-[rgba(9,11,14,0.16)] bg-[#F2F4F7] text-[#C62836] hover:bg-[#DCE2E8] hover:border-[#C62836]'
              }`}
              title={isJourneyPaused ? 'Resume cinematic journey' : 'Pause cinematic journey'}
              aria-label={isJourneyPaused ? 'Resume cinematic journey' : 'Pause cinematic journey'}
            >
              {isJourneyPaused ? <Play className="w-4 h-4 fill-current" /> : <Pause className="w-4 h-4" />}
            </button>
          )}

          {/* Audio Mute Toggle */}
          <button
            type="button"
            onClick={toggleMute}
            aria-pressed={!isMuted}
            className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border transition-colors active:scale-[0.96] shadow-sm ${
              !isMuted
                ? 'bg-[#C62836] border-[#9B1C28] text-white hover:bg-[#A61F2B]'
                : 'bg-[#F2F4F7] border-[rgba(9,11,14,0.16)] text-[#090B0E] hover:bg-[#DCE2E8] hover:border-[#C62836]'
            }`}
            title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
            aria-label={isMuted ? 'Unmute Sound' : 'Mute Sound'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {/* Universe Home Button */}
          {onReturnToUniverse && (
            <button
              type="button"
              onClick={onReturnToUniverse}
              className="min-h-[40px] px-3 sm:px-3.5 py-2 bg-[#F2F4F7] hover:bg-[#DCE2E8] active:scale-[0.96] text-[#090B0E] rounded-xl font-mono font-bold text-xs uppercase tracking-wider border border-[rgba(9,11,14,0.16)] hover:border-[#C62836] shadow-sm transition-colors flex items-center gap-1.5"
              title="Return to 3D Universe Home"
              aria-label="Return to 3D Universe Home"
            >
              <Globe className="w-3.5 h-3.5 text-[#C62836]" aria-hidden="true" />
              <span className="hidden sm:inline">Universe Home</span>
            </button>
          )}
        </div>
      </header>

      {/* 2. Interactive Mode Guidance Pill & Optional Opaque Billboard Inspector */}
      <div className="flex-1 pointer-events-none relative flex flex-col justify-between py-2 min-h-0">
        {experienceMode === 'interactive' && (
          <div className="self-start pointer-events-none inline-flex items-center gap-2 max-w-[calc(100vw-1.5rem)] px-3 py-1.5 rounded-lg bg-[#090B0E] text-[#F2F4F7] font-mono text-[10px] tracking-wider uppercase shadow-sm border border-[#C62836]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C62836] shrink-0" aria-hidden="true" />
            <span className="truncate sm:whitespace-normal">
              Interactive Mode · Drag to Orbit · Scroll to Zoom · Click Billboard
            </span>
          </div>
        )}

        {currentSection.id === 'projects' && !isTransitioning && !inspectedSection && (
          <div className="pointer-events-auto self-center sm:self-end mt-auto mb-1">
            <button
              type="button"
              onClick={() => selectBillboardByKM(4)}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#090B0E] hover:bg-[#C62836] active:scale-[0.96] text-white font-mono text-xs font-bold uppercase tracking-wider border border-[#C62836] shadow-[0_6px_20px_rgba(9,11,14,0.28)] inline-flex items-center gap-2 transition-colors"
              aria-label="Open Project Case Studies"
            >
              <Layers className="w-4 h-4 text-[#E85D68]" aria-hidden="true" />
              <span>Inspect Project Case Studies</span>
            </button>
          </div>
        )}

        <AnimatePresence>
          {inspectedSection && (
            inspectedSection.id === 'projects' ? (
              <Suspense fallback={null}>
                <ProjectShowcaseModal onClose={closeInspector} />
              </Suspense>
            ) : (
            <div
              onClick={closeInspector}
              className="pointer-events-auto fixed inset-0 z-40 bg-[#090B0E]/45 flex items-end sm:items-center justify-center sm:justify-end p-3 sm:p-6 pb-24 sm:pb-24"
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={`Inspect ${inspectedSection.title}`}
                onClick={(e) => e.stopPropagation()}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                className="w-full max-w-md rounded-2xl bg-[#F2F4F7] border border-[rgba(9,11,14,0.18)] shadow-[0_16px_48px_rgba(9,11,14,0.28)] p-4 sm:p-5 text-[#090B0E] font-sans"
              >
                <div className="flex items-start justify-between gap-3 border-b border-[rgba(9,11,14,0.12)] pb-3">
                  <div>
                    <div className="text-[10px] font-mono font-bold text-[#C62836] uppercase tracking-wider">
                      SECTION {inspectedSection.sectionNumber} · KM {inspectedSection.km.toFixed(1)}
                    </div>
                    <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-[#090B0E]">
                      {inspectedSection.title}
                    </h2>
                  </div>
                  <button
                    ref={closeBtnRef}
                    type="button"
                    onClick={closeInspector}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-[#DCE2E8] hover:bg-[#C62836] hover:text-white active:scale-[0.96] text-[#090B0E] transition-colors border border-[rgba(9,11,14,0.14)]"
                    aria-label="Close billboard inspector"
                    title="Close (Esc)"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="mt-2.5 text-xs text-[#171B20] leading-relaxed font-medium">{inspectedSection.tagline}</p>

                <ul className="mt-3 space-y-2 max-h-44 overflow-y-auto overscroll-contain pr-1 text-xs text-[#171B20]">
                  {inspectedSection.bulletPoints.slice(0, 6).map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2 leading-relaxed">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#C62836] shrink-0" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                {inspectedSection.contactInfo && (
                  <div className="mt-3 pt-3 border-t border-[rgba(9,11,14,0.12)] flex flex-wrap gap-2 text-[11px] font-mono">
                    <a
                      href={`mailto:${inspectedSection.contactInfo.email}`}
                      className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[#C62836] text-white font-bold inline-flex items-center gap-1.5 hover:bg-[#A61F2B] active:scale-[0.96] transition-colors"
                    >
                      Email <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={inspectedSection.contactInfo.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[#090B0E] text-white font-bold inline-flex items-center gap-1.5 hover:bg-[#171B20] active:scale-[0.96] transition-colors"
                    >
                      GitHub <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={inspectedSection.contactInfo.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[#DCE2E8] text-[#090B0E] font-bold inline-flex items-center gap-1.5 hover:border-[#C62836] hover:text-[#C62836] active:scale-[0.96] border border-[rgba(9,11,14,0.16)] transition-colors"
                    >
                      LinkedIn <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </motion.div>
            </div>
            )
          )}
        </AnimatePresence>
      </div>

      {/* 3. SEQUENTIAL NAVIGATION CONTROL DOCK */}
      <footer className="w-full shrink-0 pt-2 pointer-events-none">
        <HighwayNavigationUI onReturnToUniverse={onReturnToUniverse} />
      </footer>
    </div>
  );
};
