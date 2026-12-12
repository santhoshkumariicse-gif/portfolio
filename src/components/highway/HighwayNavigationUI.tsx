import React, { useEffect } from 'react';
import { useHighwayState } from './HighwayStateContext';
import { ArrowLeft, ArrowRight, Home, Check } from 'lucide-react';

export interface HighwayNavigationUIProps {
  onReturnToUniverse?: () => void;
}

export const HighwayNavigationUI: React.FC<HighwayNavigationUIProps> = ({ onReturnToUniverse }) => {
  const {
    currentSectionIndex,
    totalSections,
    isTransitioning,
    isJourneyPaused,
    inspectedSectionIndex,
    goToNextSection,
    goToPrevSection,
    goToSection,
    selectBillboardByKM,
    closeInspector
  } = useHighwayState();

  const isFirstSection = currentSectionIndex === 0;
  const isFinalSection = currentSectionIndex === totalSections - 1;
  const controlsLocked = isTransitioning && !isJourneyPaused;
  const formattedCurrent = String(currentSectionIndex + 1).padStart(2, '0');
  const formattedTotal = String(totalSections).padStart(2, '0');

  // Keyboard navigation: ArrowRight / ArrowLeft / Enter / Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable
      ) {
        return;
      }

      if (e.key === 'Escape') {
        closeInspector();
        return;
      }

      if (inspectedSectionIndex !== null) {
        return;
      }

      if (e.key === 'Enter' && target === document.body) {
        if (!controlsLocked) {
          selectBillboardByKM(currentSectionIndex + 1);
        }
        return;
      }

      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        if (!controlsLocked && !isFinalSection) {
          goToNextSection();
        }
      } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        if (!controlsLocked && !isFirstSection) {
          goToPrevSection();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [controlsLocked, isFirstSection, isFinalSection, currentSectionIndex, inspectedSectionIndex, goToNextSection, goToPrevSection, selectBillboardByKM, closeInspector]);

  return (
    <nav
      aria-label="Sequential Presentation Navigation"
      className="pointer-events-auto flex items-center justify-center w-full select-none"
    >
      <div className="flex items-center gap-2 sm:gap-4 px-3 py-2 sm:px-5 sm:py-2.5 rounded-2xl bg-[#F2F4F7] border border-[rgba(9,11,14,0.16)] shadow-[0_12px_36px_rgba(9,11,14,0.14)] font-mono">
        {/* 1. PREVIOUS SECTION BUTTON */}
        {!isFirstSection ? (
          <button
            type="button"
            onClick={goToPrevSection}
            disabled={controlsLocked}
            className={`min-h-[40px] px-3 py-2 sm:px-4 sm:py-2 rounded-xl border text-xs font-bold uppercase transition-colors flex items-center gap-1.5 ${
              controlsLocked
                ? 'opacity-45 cursor-not-allowed bg-[#DCE2E8] border-[rgba(9,11,14,0.12)] text-[#626C78]'
                : 'bg-[#DCE2E8] border-[rgba(9,11,14,0.16)] text-[#090B0E] hover:border-[#C62836] hover:bg-[#C62836] hover:text-white active:scale-[0.96]'
            }`}
            title="Navigate to Previous Section (Hotkey: Left Arrow)"
            aria-label="Previous Section"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">PREVIOUS</span>
            <span className="sm:hidden">PREV</span>
          </button>
        ) : (
          <div className="w-1 sm:w-2" aria-hidden="true" />
        )}

        {/* 2. SECTION INDICATOR & 7 INTERACTIVE PIPS */}
        <div className="flex flex-col items-center px-1.5 sm:px-4">
          <div className="flex items-baseline gap-1 text-[10px] text-[#171B20] uppercase tracking-wider font-bold tabular-nums">
            <span>SECTION</span>
            <span className="text-sm sm:text-base font-black text-[#C62836] tracking-wider">
              {formattedCurrent}
            </span>
            <span className="text-xs text-[#4E5763]">/ {formattedTotal}</span>
          </div>

          {/* 7 Section Quick Jump Pips (24px+ touch hit area wrapper) */}
          <div className="flex items-center gap-0.5 mt-0.5">
            {Array.from({ length: totalSections }).map((_, idx) => {
              const isActive = idx === currentSectionIndex;
              const isPassed = idx < currentSectionIndex;

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => goToSection(idx)}
                  disabled={controlsLocked}
                  aria-current={isActive ? 'step' : undefined}
                  className="min-h-[24px] min-w-[20px] px-0.5 flex items-center justify-center rounded-md disabled:opacity-50"
                  title={`Jump to Section 0${idx + 1}`}
                  aria-label={`Jump to Section 0${idx + 1}`}
                >
                  <span
                    className={`h-1.5 rounded-full transition-all block ${
                      isActive
                        ? 'w-5 sm:w-6 bg-[#C62836] shadow-[0_0_8px_rgba(198,40,54,0.55)]'
                        : isPassed
                        ? 'w-2.5 bg-[#090B0E] hover:bg-[#C62836]'
                        : 'w-2.5 bg-[#87919D] hover:bg-[#090B0E]'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. NEXT SECTION OR FINISH / BACK TO HOME BUTTON */}
        {!isFinalSection ? (
          <button
            type="button"
            onClick={goToNextSection}
            disabled={controlsLocked}
            className={`min-h-[40px] px-4 py-2 sm:px-5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold uppercase transition-colors flex items-center gap-2 shadow-[0_4px_16px_rgba(198,40,54,0.28)] border border-[#9B1C28] ${
              controlsLocked
                ? 'opacity-50 cursor-not-allowed bg-[#C62836]/45 text-white'
                : 'bg-[#C62836] hover:bg-[#A61F2B] text-white active:scale-[0.96]'
            }`}
            title="Navigate to Next Section (Hotkey: Right Arrow)"
            aria-label="Next Section"
          >
            <span>NEXT SECTION</span>
            <ArrowRight className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onReturnToUniverse}
            className="min-h-[40px] px-4 py-2 sm:px-5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold uppercase transition-colors flex items-center gap-2 bg-[#090B0E] hover:bg-[#171B20] text-white shadow-[0_4px_20px_rgba(9,11,14,0.3)] active:scale-[0.96] border border-[#090B0E]"
            title="Finish Journey & Return to Universe Homepage"
            aria-label="Finish and Return to Home"
          >
            <Check className="w-4 h-4 text-[#C62836] shrink-0" aria-hidden="true" />
            <span>FINISH / HOME</span>
            <Home className="w-3.5 h-3.5 text-white shrink-0" aria-hidden="true" />
          </button>
        )}
      </div>
    </nav>
  );
};
