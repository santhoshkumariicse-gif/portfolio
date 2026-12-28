import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Volume2, VolumeX, Menu, X, ArrowUpRight, Compass } from 'lucide-react';
import { EDITORIAL_EASE } from './MotionPrimitives';

export interface EditorialNavProps {
  activeSection: string;
  isMuted: boolean;
  onToggleMute: () => void;
  onLaunchHighway: () => void;
  scrollProgress: number;
}

const NAV_ITEMS = [
  { id: 'overview', label: 'Index', code: '00' },
  { id: 'orbit', label: 'Projects', code: '01' },
  { id: 'services', label: 'Services', code: '02' },
  { id: 'identity', label: 'Stack & Bio', code: '03' },
  { id: 'contact', label: 'Contact', code: '04' }
];

export const EditorialNav: React.FC<EditorialNavProps> = ({
  activeSection,
  isMuted,
  onToggleMute,
  onLaunchHighway,
  scrollProgress
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const scrollToSection = (id: string) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-colors duration-200 border-b ${
          isScrolled
            ? 'bg-[#F2F4F7]/95 backdrop-blur-md border-[var(--border-strong)] shadow-sm'
            : 'bg-[#DCE2E8]/90 backdrop-blur-sm border-[var(--border)]'
        }`}
      >
        {/* Scroll Progress Hairline */}
        <div
          aria-hidden="true"
          className="absolute bottom-[-1px] left-0 h-[2px] bg-[var(--accent)] transition-[width] duration-75"
          style={{ width: `${Math.min(100, Math.max(0, scrollProgress * 100))}%` }}
        />

        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-3">
          {/* Brand Monogram & Identity */}
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('overview');
            }}
            className="flex items-center gap-2.5 group shrink-0 min-w-0"
            aria-label="Santhosh Kumar M — Back to top"
          >
            <span className="w-7 h-7 rounded-sm bg-[var(--primary-text)] text-[var(--surface)] flex items-center justify-center font-mono text-[11px] font-bold tracking-tighter border border-[var(--primary-text)] group-hover:bg-[var(--accent)] group-hover:border-[var(--accent)] transition-colors shrink-0">
              SK
            </span>
            <div className="hidden sm:flex flex-col leading-none">
              <span className="font-mono text-[11px] font-bold tracking-[0.14em] text-[var(--primary-text)] uppercase">
                SANTHOSH KUMAR M
              </span>
              <span className="font-mono text-[9px] tracking-[0.12em] text-[var(--muted)] uppercase mt-0.5">
                CSE · CYBERSECURITY
              </span>
            </div>
          </a>

          {/* Desktop Editorial Navigation */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(item.id);
                  }}
                  className={`relative px-3 py-2 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors flex items-center gap-1.5 rounded-sm ${
                    isActive
                      ? 'text-[var(--primary-text)] font-bold'
                      : 'text-[var(--muted)] hover:text-[var(--primary-text)] font-medium'
                  }`}
                  aria-current={isActive ? 'true' : undefined}
                >
                  <span className={isActive ? 'text-[var(--accent)]' : 'text-[var(--muted-dark)]'}>
                    {item.code}
                  </span>
                  <span>{item.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-dot"
                      transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                      className="w-1 h-1 rounded-full bg-[var(--accent)]"
                      aria-hidden="true"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              aria-pressed={!isMuted}
              aria-label={isMuted ? 'Unmute Sound' : 'Mute Sound'}
              title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
              className={`w-9 h-9 rounded-sm border flex items-center justify-center transition-colors shrink-0 ${
                !isMuted
                  ? 'bg-[var(--accent)] border-[var(--accent-deep)] text-white hover:bg-[var(--accent-hover)]'
                  : 'bg-[var(--surface)] border-[var(--border-strong)] text-[var(--primary-text)] hover:border-[var(--accent)]'
              }`}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onLaunchHighway}
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-sm bg-[var(--primary-text)] hover:bg-[var(--accent)] text-[var(--surface)] font-mono text-[10px] font-bold uppercase tracking-[0.12em] transition-colors shrink-0"
              title="Launch the interactive 3D Highway Portfolio"
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>3D Highway</span>
              <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden w-9 h-9 rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--primary-text)] flex items-center justify-center hover:border-[var(--accent)] transition-colors"
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav-drawer"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
            className="fixed top-16 left-0 right-0 z-30 bg-[var(--surface)] border-b border-[var(--border-strong)] shadow-xl lg:hidden"
          >
            <nav aria-label="Mobile navigation" className="px-4 py-4 flex flex-col divide-y divide-[var(--border)]">
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection(item.id);
                    }}
                    className={`py-3.5 flex items-center justify-between font-mono text-xs uppercase tracking-[0.14em] ${
                      isActive ? 'text-[var(--accent)] font-bold' : 'text-[var(--primary-text)] font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="text-[var(--accent)]">{item.code}</span>
                      <span>{item.label}</span>
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[var(--muted)]" aria-hidden="true" />
                  </a>
                );
              })}
              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onLaunchHighway();
                  }}
                  className="w-full h-11 rounded-sm bg-[var(--primary-text)] hover:bg-[var(--accent)] text-[var(--surface)] font-mono text-xs font-bold uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition-colors"
                >
                  <Compass className="w-4 h-4" aria-hidden="true" />
                  <span>Launch 3D Highway Journey</span>
                </button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
