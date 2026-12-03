import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { PORTFOLIO_SECTIONS, PortfolioSection, getSectionByIndex } from './HighwaySections';
import { SoundFX } from '../../utils/SoundFX';

export type HighwayExperienceMode = 'cinematic' | 'interactive';

export interface HighwayStateContextType {
  currentSectionIndex: number;
  currentSection: PortfolioSection;
  totalSections: number;
  isTransitioning: boolean;
  progress: number;
  currentKM: number;
  isMuted: boolean;
  isJourneyPaused: boolean;
  experienceMode: HighwayExperienceMode;
  inspectedSectionIndex: number | null;
  getLiveProgress: () => number;
  goToNextSection: () => void;
  goToPrevSection: () => void;
  goToSection: (index: number) => void;
  toggleMute: () => void;
  toggleJourneyPause: () => void;
  setExperienceMode: (mode: HighwayExperienceMode) => void;
  selectBillboardByKM: (km: number) => void;
  markPointerDrag: () => void;
  closeInspector: () => void;
  stepFrame: (delta: number) => void;
}

const HighwayStateContext = createContext<HighwayStateContextType | null>(null);

export const HighwayStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Initialize at Section 01: About Me (KM 1.0)
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [progress, setProgress] = useState(PORTFOLIO_SECTIONS[0].progress);
  const [currentKM, setCurrentKM] = useState(PORTFOLIO_SECTIONS[0].km);
  const [isMuted, setIsMuted] = useState(() => SoundFX.getMuted());
  const [isJourneyPaused, setIsJourneyPaused] = useState(false);
  const [experienceMode, setExperienceModeState] = useState<HighwayExperienceMode>('cinematic');
  const [inspectedSectionIndex, setInspectedSectionIndex] = useState<number | null>(null);

  // High-performance animation refs (bypasses React render loop during camera glide)
  const currentProgressRef = useRef(PORTFOLIO_SECTIONS[0].progress);
  const targetProgressRef = useRef(PORTFOLIO_SECTIONS[0].progress);
  const isTransitioningRef = useRef(false);
  const isJourneyPausedRef = useRef(false);
  const sectionIndexRef = useRef(0);
  const suppressClickUntilRef = useRef(0);

  const totalSections = PORTFOLIO_SECTIONS.length;
  const currentSection = getSectionByIndex(currentSectionIndex);

  // Sync mute state with global SoundFX & clean up highway audio on unmount
  useEffect(() => {
    const unsubscribe = SoundFX.subscribe((muted) => {
      setIsMuted(muted);
    });
    if (!SoundFX.getMuted()) {
      SoundFX.playHighwayAmbient();
    }
    return () => {
      unsubscribe();
      SoundFX.stopHighwayAmbient();
      SoundFX.stopEffectAudio();
    };
  }, []);

  const getLiveProgress = useCallback(() => currentProgressRef.current, []);

  const goToSection = useCallback((index: number) => {
    // Prevent overlapping transitions while actively animating, unless unpausing from a paused mid-transition
    if (isTransitioningRef.current && !isJourneyPausedRef.current) return;

    const clamped = Math.max(0, Math.min(index, totalSections - 1));
    const resumingSameTarget = isJourneyPausedRef.current && isTransitioningRef.current && clamped === sectionIndexRef.current;

    if (clamped === sectionIndexRef.current && !resumingSameTarget) return;

    // Close any open inspector when navigating chapters
    setInspectedSectionIndex(null);

    if (isJourneyPausedRef.current) {
      isJourneyPausedRef.current = false;
      setIsJourneyPaused(false);
    }

    sectionIndexRef.current = clamped;
    setCurrentSectionIndex(clamped);

    const target = PORTFOLIO_SECTIONS[clamped].progress;
    targetProgressRef.current = target;
    isTransitioningRef.current = true;
    setIsTransitioning(true);

    SoundFX.playChapterWhoosh();
  }, [totalSections]);

  const goToNextSection = useCallback(() => {
    if (isTransitioningRef.current && !isJourneyPausedRef.current) return;
    if (sectionIndexRef.current < totalSections - 1) {
      goToSection(sectionIndexRef.current + 1);
    }
  }, [goToSection, totalSections]);

  const goToPrevSection = useCallback(() => {
    if (isTransitioningRef.current && !isJourneyPausedRef.current) return;
    if (sectionIndexRef.current > 0) {
      goToSection(sectionIndexRef.current - 1);
    }
  }, [goToSection]);

  const toggleMute = useCallback(() => {
    const next = !SoundFX.getMuted();
    SoundFX.setMuted(next, true);
  }, []);

  const toggleJourneyPause = useCallback(() => {
    const next = !isJourneyPausedRef.current;
    isJourneyPausedRef.current = next;
    setIsJourneyPaused(next);
  }, []);

  const setExperienceMode = useCallback((mode: HighwayExperienceMode) => {
    setExperienceModeState(mode);
    SoundFX.playModeSwitch();
    if (mode === 'interactive' && isJourneyPausedRef.current) {
      // Unpause when entering interactive inspection mode so camera settles cleanly
      isJourneyPausedRef.current = false;
      setIsJourneyPaused(false);
    }
  }, []);

  const markPointerDrag = useCallback(() => {
    suppressClickUntilRef.current = typeof performance !== 'undefined' ? performance.now() + 250 : Date.now() + 250;
  }, []);

  const selectBillboardByKM = useCallback((km: number) => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now < suppressClickUntilRef.current) {
      return;
    }
    const targetIdx = Math.max(0, Math.min(Math.round(km) - 1, totalSections - 1));
    if (targetIdx !== sectionIndexRef.current) {
      goToSection(targetIdx);
      return;
    }
    if (!isTransitioningRef.current) {
      setInspectedSectionIndex((prev) => (prev === targetIdx ? null : targetIdx));
    }
  }, [goToSection, totalSections]);

  const closeInspector = useCallback(() => {
    setInspectedSectionIndex(null);
  }, []);

  // Frame stepping loop driven by R3F useFrame (no per-frame React setState!)
  const stepFrame = useCallback((delta: number) => {
    if (isJourneyPausedRef.current) return;
    const dt = Math.min(delta, 0.1);
    const current = currentProgressRef.current;
    const target = targetProgressRef.current;
    const diff = target - current;

    if (Math.abs(diff) > 0.0005) {
      const nextProgress = THREE.MathUtils.damp(current, target, 4.2, dt);
      currentProgressRef.current = nextProgress;
    } else if (isTransitioningRef.current) {
      currentProgressRef.current = target;
      isTransitioningRef.current = false;
      setProgress(target);
      setCurrentKM(target * 7.0);
      setIsTransitioning(false);
      SoundFX.playMilestoneChime();
    }
  }, []);

  return (
    <HighwayStateContext.Provider
      value={{
        currentSectionIndex,
        currentSection,
        totalSections,
        isTransitioning,
        progress,
        currentKM,
        isMuted,
        isJourneyPaused,
        experienceMode,
        inspectedSectionIndex,
        getLiveProgress,
        goToNextSection,
        goToPrevSection,
        goToSection,
        toggleMute,
        toggleJourneyPause,
        setExperienceMode,
        selectBillboardByKM,
        markPointerDrag,
        closeInspector,
        stepFrame
      }}
    >
      {children}
    </HighwayStateContext.Provider>
  );
};

export const useHighwayState = (): HighwayStateContextType => {
  const context = useContext(HighwayStateContext);
  if (!context) {
    throw new Error('useHighwayState must be used within a HighwayStateProvider');
  }
  return context;
};
