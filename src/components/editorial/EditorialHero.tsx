import React, { useRef } from 'react';
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import { ArrowDownRight, Play, ShieldCheck, MapPin, Terminal } from 'lucide-react';
import { personalProfileData } from '../../data/profile';
import { educationData } from '../../data/education';
import { EDITORIAL_EASE, ReticleCorners } from './MotionPrimitives';

export interface EditorialHeroProps {
  onExploreOrbit: () => void;
  onLaunchHighway: () => void;
}

export const EditorialHero: React.FC<EditorialHeroProps> = ({
  onExploreOrbit,
  onLaunchHighway
}) => {
  const heroRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start']
  });

  const portraitY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [0, 48]);
  const indexY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [0, -28]);

  return (
    <section
      id="overview"
      ref={heroRef}
      className="relative pt-24 sm:pt-28 lg:pt-32 pb-12 sm:pb-16 overflow-x-clip border-b border-[var(--border-strong)]"
    >
      {/* Subtle Asymmetric Hairline Architecture Background */}
      <div aria-hidden="true" className="pointer-events-none max-w-[1440px] mx-auto absolute inset-0 left-1/2 -translate-x-1/2 w-full">
        <div className="hidden lg:block absolute top-0 bottom-0 left-[58.33%] w-[1px] bg-[var(--border)]" />
        <div className="hidden xl:block absolute top-0 bottom-0 left-[8.33%] w-[1px] bg-[var(--border)] opacity-60" />
      </div>

      <div className="relative max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Top Metadata Telemetry Row */}
        <motion.div
          initial={reduced ? undefined : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
          className="flex flex-wrap items-center justify-between gap-3 pb-6 sm:pb-8 border-b border-[var(--border)] font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em]"
        >
          <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-[var(--secondary-text)]">
            <span className="inline-flex items-center gap-1.5 font-bold text-[var(--primary-text)]">
              <span className="w-2 h-2 rounded-full bg-[var(--accent)]" aria-hidden="true" />
              <span>INDEX // 2026</span>
            </span>
            <span className="text-[var(--muted-dark)] hidden sm:inline">/</span>
            <span className="inline-flex items-center gap-1 text-[var(--muted)]">
              <MapPin className="w-3 h-3 text-[var(--accent)]" aria-hidden="true" />
              <span>NAMAKKAL, IN · 11.21°N 78.16°E</span>
            </span>
          </div>

          <div className="flex items-center gap-2 px-2.5 py-1 bg-[var(--surface)] border border-[var(--border-strong)] rounded-sm text-[var(--primary-text)] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span>OPEN TO INTERNSHIPS &amp; SECURITY ROLES</span>
          </div>
        </motion.div>

        {/* Main Asymmetric 12-Column Editorial Composition */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pt-8 sm:pt-12 items-start">
          {/* LEFT 7 COLUMNS: Expressive Editorial Typography */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6 sm:space-y-8 min-w-0">
            <motion.div
              style={{ y: indexY }}
              initial={reduced ? undefined : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.05, ease: EDITORIAL_EASE }}
              className="space-y-4 sm:space-y-5"
            >
              <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--accent)] font-bold">
                <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>[00] // DEVELOPER DOSSIER</span>
              </div>

              <h1 className="font-sans font-black uppercase text-[var(--primary-text)] tracking-[-0.045em] leading-[0.89] text-[clamp(2.55rem,7.2vw,6.2rem)] break-words">
                {personalProfileData.name}
              </h1>

              <p className="font-serif italic text-[clamp(1.35rem,3vw,2.4rem)] leading-[1.16] text-[var(--secondary-text)] max-w-2xl">
                Engineering resilient web systems, Python automation, and defensive security workflows.
              </p>
            </motion.div>

            {/* Left-aligned Technical Summary & Actions */}
            <motion.div
              initial={reduced ? undefined : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.14, ease: EDITORIAL_EASE }}
              className="grid grid-cols-1 sm:grid-cols-12 gap-5 sm:gap-6 pt-4 border-t border-[var(--border)] items-start"
            >
              <div className="sm:col-span-7 space-y-3">
                <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--secondary-text)]">
                  B.E. Computer Science &amp; Engineering undergraduate at{' '}
                  <strong className="font-semibold text-[var(--primary-text)]">
                    {educationData.institution}
                  </strong>{' '}
                  (Exp. {educationData.expectedGraduation}). Focused on web application security,
                  vulnerability assessment labs, structured software engineering, and practical automation tooling.
                </p>

                <div className="flex flex-wrap gap-2 font-mono text-[10px] uppercase tracking-[0.08em]">
                  {['AppSec', 'Python Tooling', 'Full-Stack Web', 'CTF Practice'].map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-1 bg-[var(--surface)] border border-[var(--border)] text-[var(--primary-text)] font-semibold rounded-sm"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-5 flex flex-col gap-2.5 w-full">
                <button
                  type="button"
                  onClick={onExploreOrbit}
                  className="w-full min-h-[46px] px-4 py-3 bg-[var(--primary-text)] hover:bg-[var(--accent)] active:scale-[0.98] text-[var(--surface)] font-mono text-[11px] font-bold uppercase tracking-[0.14em] rounded-sm transition-colors flex items-center justify-between gap-2"
                >
                  <span>Explore Orbit</span>
                  <ArrowDownRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onLaunchHighway}
                  className="w-full min-h-[46px] px-4 py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] active:scale-[0.98] text-white font-mono text-[11px] font-bold uppercase tracking-[0.14em] rounded-sm transition-colors flex items-center justify-between gap-2 border border-[var(--accent-deep)]"
                  title="Launch the interactive 3D Highway Experience"
                >
                  <span>VIEW JOURNEY</span>
                  <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                </button>

                <span className="font-mono text-[10px] text-[var(--muted)] tracking-wider uppercase">
                  ↑ Optional 3D Highway Showcase
                </span>
              </div>
            </motion.div>

            {/* Verified Editorial Facts Strip (No Fake Stats!) */}
            <motion.div
              initial={reduced ? undefined : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.24 }}
              className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[var(--border-strong)] border border-[var(--border-strong)]"
            >
              {[
                { label: 'DEGREE', value: 'B.E. CSE' },
                { label: 'GRADUATION', value: 'MAY 2027' },
                { label: 'GPA SCORE', value: '7.2 / 10' },
                { label: 'INTERNSHIPS', value: '02 ROLES' }
              ].map((fact) => (
                <div key={fact.label} className="bg-[var(--surface)] px-3.5 py-3">
                  <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--muted)] font-semibold">
                    {fact.label}
                  </div>
                  <div className="font-mono text-sm sm:text-base font-bold text-[var(--primary-text)] mt-0.5 tabular-nums">
                    {fact.value}
                  </div>
                </div>
              ))}
            </motion.div>
          </div>

          {/* RIGHT 5 COLUMNS: Technical Portrait Dossier Plate */}
          <motion.div
            style={{ y: portraitY }}
            initial={reduced ? undefined : { opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.12, ease: EDITORIAL_EASE }}
            className="lg:col-span-5 lg:pl-4 w-full"
          >
            <div className="relative bg-[var(--surface)] border border-[var(--border-strong)] p-3 sm:p-4 shadow-[0_18px_48px_rgba(9,11,14,0.08)]">
              <ReticleCorners />

              {/* Plate Header */}
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)] pb-2.5 mb-2.5 border-b border-[var(--border)]">
                <span className="text-[var(--primary-text)] font-bold">FIG 00.1 // PORTRAIT</span>
                <span>VERIFIED PROFILE</span>
              </div>

              {/* Portrait Frame */}
              <div className="relative aspect-[4/4.2] sm:aspect-[4/3.9] w-full overflow-hidden bg-[var(--primary-text)] border border-[var(--border)]">
                <img
                  src={personalProfileData.photoUrl}
                  alt="Formal portrait of Santhosh Kumar M"
                  className="w-full h-full object-cover object-top"
                />
                {/* Crisp Bottom Technical Label Plate */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#090B0E]/90 via-[#090B0E]/45 to-transparent p-3.5 sm:p-4 flex items-end justify-between gap-2 text-white">
                  <div>
                    <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-[#DCE2E8]">
                      ROLE TARGET
                    </div>
                    <div className="font-sans text-xs sm:text-sm font-bold leading-snug">
                      Cybersecurity &amp; Software Engineering
                    </div>
                  </div>
                  <span className="font-mono text-[10px] px-2 py-0.5 bg-[var(--accent)] text-white font-bold rounded-sm shrink-0">
                    IST +05:30
                  </span>
                </div>
              </div>

              {/* Plate Footer Metadata */}
              <div className="pt-3 mt-3 border-t border-[var(--border)] grid grid-cols-2 gap-3 font-mono text-[10px]">
                <div>
                  <span className="text-[var(--muted)] block uppercase tracking-wider">CURRENT TENURE</span>
                  <span className="text-[var(--primary-text)] font-bold">Cybernaut · Python Dev</span>
                </div>
                <div className="text-right">
                  <span className="text-[var(--muted)] block uppercase tracking-wider">FOCUS AREAS</span>
                  <span className="text-[var(--primary-text)] font-bold">OWASP · APIs · Automation</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Bottom Editorial Chapter Index Rail */}
        <div className="mt-10 sm:mt-14 pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span><strong className="text-[var(--accent)]">01</strong> Elliptical Project Orbit</span>
            <span><strong className="text-[var(--accent)]">02</strong> Engineering Services</span>
            <span><strong className="text-[var(--accent)]">03</strong> Interactive Stack &amp; Bio</span>
            <span><strong className="text-[var(--accent)]">04</strong> Direct Dispatch</span>
          </div>
          <span className="text-[var(--primary-text)] font-bold">SCROLL TO INSPECT ↓</span>
        </div>
      </div>
    </section>
  );
};
