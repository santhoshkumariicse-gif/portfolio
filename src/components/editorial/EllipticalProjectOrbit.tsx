import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useReducedMotion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  ArrowUpRight,
  GitBranch,
  Layers,
  MousePointer2
} from 'lucide-react';
import { ProjectCaseStudy, resolveAsset } from '../../data/projectCaseStudies';
import { ReticleCorners, SectionIndexHeader } from './MotionPrimitives';

export interface EllipticalProjectOrbitProps {
  projects: ProjectCaseStudy[];
  onSelectProject: (project: ProjectCaseStudy) => void;
}

const TWO_PI = Math.PI * 2;
const FRONT_ANGLE = Math.PI / 2; // Bottom-center of horizontal ellipse (sin = +1)
const ORBIT_SPEED = 0.22; // radians per second (~28s per full clockwise revolution)

function normalizeAngle(angle: number): number {
  let a = angle % TWO_PI;
  if (a < 0) a += TWO_PI;
  return a;
}

export const EllipticalProjectOrbit: React.FC<EllipticalProjectOrbitProps> = ({
  projects,
  onSelectProject
}) => {
  const count = projects.length;
  const stepAngle = TWO_PI / count;
  const prefersReduced = useReducedMotion();

  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  // Orbit geometry state measured live from container width
  const [dims, setDims] = useState({ width: 1120, height: 470, cardW: 270, cardH: 210 });

  // Live animation refs (no React re-render per animation frame!)
  const angleRef = useRef<number>(0);
  const targetAngleRef = useRef<number | null>(null);
  const isHoveredRef = useRef<boolean>(false);
  const isFocusedRef = useRef<boolean>(false);
  const isPausedRef = useRef<boolean>(Boolean(prefersReduced));
  const activeIdxRef = useRef<number>(0);

  const [isPaused, setIsPaused] = useState<boolean>(Boolean(prefersReduced));
  const [isHovering, setIsHovering] = useState<boolean>(false);
  const [hoveredProject, setHoveredProject] = useState<ProjectCaseStudy | null>(null);
  const [activeIndex, setActiveIndex] = useState<number>(0);

  // Keep refs synced with state/preferences
  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    if (prefersReduced) {
      setIsPaused(true);
      isPausedRef.current = true;
    }
  }, [prefersReduced]);

  // Measure container responsively so ellipse never clips horizontally
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateDims = () => {
      const w = el.clientWidth || window.innerWidth;
      if (w < 400) {
        setDims({ width: w, height: 224, cardW: 112, cardH: 88 });
      } else if (w < 640) {
        setDims({ width: w, height: 248, cardW: 136, cardH: 104 });
      } else if (w < 900) {
        setDims({ width: w, height: 410, cardW: 214, cardH: 164 });
      } else if (w < 1180) {
        setDims({ width: w, height: 460, cardW: 242, cardH: 184 });
      } else {
        setDims({ width: w, height: 500, cardW: 266, cardH: 196 });
      }
    };

    updateDims();
    const ro = new ResizeObserver(updateDims);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Compute front-most card index from a given base angle
  const computeFrontIndex = useCallback(
    (baseAngle: number) => {
      let bestIdx = 0;
      let bestSin = -Infinity;
      for (let i = 0; i < count; i++) {
        const theta = FRONT_ANGLE + baseAngle + i * stepAngle;
        const s = Math.sin(theta);
        if (s > bestSin) {
          bestSin = s;
          bestIdx = i;
        }
      }
      return bestIdx;
    },
    [count, stepAngle]
  );

  // Snap targetAngle so specific project index rotates to the front smoothly
  const rotateToIndex = useCallback(
    (idx: number) => {
      const desiredMod = normalizeAngle(-idx * stepAngle);
      const currentMod = normalizeAngle(angleRef.current);
      let delta = desiredMod - currentMod;
      if (delta > Math.PI) delta -= TWO_PI;
      if (delta < -Math.PI) delta += TWO_PI;
      targetAngleRef.current = angleRef.current + delta;
      activeIdxRef.current = idx;
      setActiveIndex(idx);
    },
    [stepAngle]
  );

  const handleNext = useCallback(() => {
    const nextIdx = (activeIdxRef.current + 1) % count;
    // Clockwise step: bring next index to front
    const desiredMod = normalizeAngle(-nextIdx * stepAngle);
    const currentMod = normalizeAngle(angleRef.current);
    let delta = desiredMod - currentMod;
    if (delta > 0) delta -= TWO_PI;
    targetAngleRef.current = angleRef.current + delta;
    activeIdxRef.current = nextIdx;
    setActiveIndex(nextIdx);
  }, [count, stepAngle]);

  const handlePrev = useCallback(() => {
    const prevIdx = (activeIdxRef.current - 1 + count) % count;
    const desiredMod = normalizeAngle(-prevIdx * stepAngle);
    const currentMod = normalizeAngle(angleRef.current);
    let delta = desiredMod - currentMod;
    if (delta < 0) delta += TWO_PI;
    targetAngleRef.current = angleRef.current + delta;
    activeIdxRef.current = prevIdx;
    setActiveIndex(prevIdx);
  }, [count, stepAngle]);

  // Apply GPU-accelerated transforms directly to DOM nodes inside rAF loop
  const renderOrbitPositions = useCallback(
    (baseAngle: number) => {
      const isCompact = dims.width < 640;
      const rx = Math.max(82, (dims.width - dims.cardW) * (isCompact ? 0.45 : 0.46));
      const ry = isCompact ? 58 : Math.max(96, (dims.height - dims.cardH) * 0.44);
      const centerY = isCompact ? dims.height * 0.46 : dims.height * 0.48;
      const minScale = isCompact ? 0.64 : 0.62;

      for (let i = 0; i < count; i++) {
        const node = cardRefs.current[i];
        if (!node) continue;

        const theta = FRONT_ANGLE + baseAngle + i * stepAngle;
        const x = Math.cos(theta) * rx;
        const y = Math.sin(theta) * ry;
        const depth = (Math.sin(theta) + 1) / 2; // 0 (back) -> 1 (front)

        const scale = minScale + depth * (1.03 - minScale);
        const opacity = 0.36 + depth * 0.64;
        const zIndex = Math.round(10 + depth * 40);

        node.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px), calc(-50% + ${(
          y +
          (centerY - dims.height / 2)
        ).toFixed(2)}px), 0) scale(${scale.toFixed(4)})`;
        node.style.opacity = opacity.toFixed(3);
        node.style.zIndex = String(zIndex);
        node.dataset.front = depth > 0.9 ? 'true' : 'false';
      }
    },
    [count, dims, stepAngle]
  );

  // Main continuous clockwise animation loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    renderOrbitPositions(angleRef.current);

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (targetAngleRef.current !== null) {
        const diff = targetAngleRef.current - angleRef.current;
        if (prefersReduced || Math.abs(diff) < 0.002) {
          angleRef.current = targetAngleRef.current;
          targetAngleRef.current = null;
        } else {
          // Smooth exponential glide toward clicked/arrow target
          angleRef.current += diff * Math.min(1, dt * 8.5);
        }
      } else if (!isPausedRef.current && !isHoveredRef.current && !isFocusedRef.current) {
        // Continuous clockwise rotation around horizontal ellipse
        angleRef.current += ORBIT_SPEED * dt;
      }

      renderOrbitPositions(angleRef.current);

      const newFront = computeFrontIndex(angleRef.current);
      if (newFront !== activeIdxRef.current) {
        activeIdxRef.current = newFront;
        setActiveIndex(newFront);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [renderOrbitPositions, computeFrontIndex, prefersReduced]);

  // Keyboard navigation scoped to orbit region
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrev();
    } else if (e.key === ' ' && (e.target as HTMLElement).tagName !== 'BUTTON') {
      e.preventDefault();
      setIsPaused((prev) => !prev);
    } else if (e.key === 'Enter' && e.target === e.currentTarget) {
      e.preventDefault();
      onSelectProject(projects[activeIndex]);
    }
  };

  // Mobile & Pointer Touch Swipe Interaction
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    isHoveredRef.current = true;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    isHoveredRef.current = false;
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) handleNext();
      else handlePrev();
    }
  };

  const isCompact = dims.width < 640;
  const rxVisual = Math.max(82, (dims.width - dims.cardW) * (isCompact ? 0.45 : 0.46));
  const ryVisual = isCompact ? 58 : Math.max(96, (dims.height - dims.cardH) * 0.44);
  const activeProject = hoveredProject || projects[activeIndex] || projects[0];
  const spotlightProject = projects[activeIndex] || projects[0];
  const isEffectivelyPaused = isPaused || isHovering;

  return (
    <section
      id="orbit"
      aria-labelledby="orbit-heading"
      className="py-16 sm:py-24 overflow-x-clip border-b border-[var(--border-strong)]"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <SectionIndexHeader
          number="01"
          label="SIGNATURE ARCHIVE // ELLIPTICAL ORBIT"
          title={
            <span id="orbit-heading">
              Selected <span className="font-serif italic font-normal text-[var(--accent)]">Systems</span> &amp; Builds
            </span>
          }
          description="Six verified architectures, prototypes, and security labs revolving on a live horizontal orbital track. Hover to pause, swipe or use arrows to inspect, click any card for the full technical case study."
          rightSlot={
            <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] px-3 py-1.5 bg-[var(--surface)] border border-[var(--border-strong)] rounded-sm">
              <span
                className={`w-2 h-2 rounded-full ${
                  isEffectivelyPaused ? 'bg-[var(--muted-dark)]' : 'bg-[var(--accent)] animate-pulse'
                }`}
                aria-hidden="true"
              />
              <span className="text-[var(--primary-text)] font-bold" data-testid="orbit-status">
                {isHovering ? 'PAUSED · HOVER' : isPaused ? 'PAUSED' : 'ORBITING CW'}
              </span>
            </div>
          }
        />

        {/* Orbital Interactive Stage */}
        <div
          className="relative bg-[var(--surface)] border border-[var(--border-strong)] overflow-hidden shadow-[0_20px_54px_rgba(9,11,14,0.06)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label="Interactive elliptical project orbit. Use left and right arrow keys to navigate, Space to pause or resume, and Enter to open the active project."
          onKeyDown={handleKeyDown}
          onMouseEnter={() => {
            isHoveredRef.current = true;
            setIsHovering(true);
          }}
          onMouseLeave={() => {
            isHoveredRef.current = false;
            setIsHovering(false);
            setHoveredProject(null);
          }}
          onFocusCapture={() => {
            isFocusedRef.current = true;
          }}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              isFocusedRef.current = false;
            }
          }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <ReticleCorners />

          {/* Top Telemetry Strip inside Orbit Frame */}
          <div className="px-4 sm:px-6 py-3 border-b border-[var(--border)] bg-[#DCE2E8]/70 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em]">
            <div className="flex items-center gap-2 text-[var(--primary-text)] font-bold">
              <Layers className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
              <span>
                ACTIVE: {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
              </span>
              <span className="text-[var(--muted-dark)] hidden sm:inline">·</span>
              <span className="text-[var(--secondary-text)] hidden sm:inline truncate max-w-[260px]">
                {activeProject.shortName}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-[var(--muted)]">
              <MousePointer2 className="w-3 h-3 text-[var(--accent)]" aria-hidden="true" />
              <span className="hidden sm:inline">Hover to Pause · ← → Keys · Click for Case Study</span>
              <span className="sm:hidden">Swipe or Tap Cards</span>
            </div>
          </div>

          {/* Elliptical Track Viewport */}
          <div
            ref={stageRef}
            className="relative w-full select-none"
            style={{ height: `${dims.height}px` }}
          >
            {/* Subtle Technical Ellipse Track SVG */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full"
              viewBox={`0 0 ${dims.width} ${dims.height}`}
              preserveAspectRatio="none"
            >
              <line
                x1="24"
                y1={dims.height * 0.48}
                x2={dims.width - 24}
                y2={dims.height * 0.48}
                stroke="rgba(9,11,14,0.08)"
                strokeDasharray="4 6"
              />
              <line
                x1={dims.width / 2}
                y1="20"
                x2={dims.width / 2}
                y2={dims.height - 20}
                stroke="rgba(9,11,14,0.08)"
                strokeDasharray="4 6"
              />
              <ellipse
                cx={dims.width / 2}
                cy={isCompact ? dims.height * 0.47 : dims.height * 0.48}
                rx={rxVisual}
                ry={ryVisual}
                fill="none"
                stroke="rgba(9,11,14,0.22)"
                strokeWidth="1"
                strokeDasharray="6 8"
              />
              <ellipse
                cx={dims.width / 2}
                cy={isCompact ? dims.height * 0.47 : dims.height * 0.48}
                rx={rxVisual * 0.56}
                ry={ryVisual * 0.56}
                fill="none"
                stroke="rgba(198,40,54,0.22)"
                strokeWidth="1"
              />
            </svg>

            {/* Orbit Center Hub Label (desktop only so compact mobile cards never clip text) */}
            {!isCompact && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 text-center z-0 max-w-[210px]"
                style={{ top: '48%' }}
              >
                <div className="font-mono text-[9px] uppercase tracking-[0.26em] text-[var(--muted)] font-bold">
                  ORBIT // 0{count}
                </div>
                <div className="font-serif italic text-xl text-[#090B0E]/85 leading-tight mt-0.5">
                  {activeProject.shortName}
                </div>
                <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-[var(--accent)] font-bold mt-1">
                  {activeProject.status}
                </div>
              </div>
            )}

            {/* Revolving Project Cards */}
            {projects.map((project, idx) => {
              const isFront = idx === activeIndex;
              return (
                <button
                  key={project.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => onSelectProject(project)}
                  onMouseEnter={() => setHoveredProject(project)}
                  onFocus={() => {
                    setHoveredProject(project);
                    rotateToIndex(idx);
                  }}
                  data-testid={`orbit-card-${project.id}`}
                  aria-label={`Open technical case study for ${project.title}`}
                  style={{
                    width: `${dims.cardW}px`,
                    height: `${dims.cardH}px`,
                    top: '50%',
                    left: '50%',
                    willChange: 'transform, opacity'
                  }}
                  className={`absolute rounded-sm text-left overflow-hidden flex flex-col bg-[var(--surface)] border transition-colors duration-200 cursor-pointer group ${
                    isFront
                      ? 'border-[var(--accent)] shadow-[0_22px_50px_rgba(9,11,14,0.22)] ring-1 ring-[#C62836]/40'
                      : 'border-[var(--border-strong)] shadow-[0_10px_28px_rgba(9,11,14,0.12)] hover:border-[var(--accent)]'
                  }`}
                >
                  {/* Card Visual Header */}
                  <div className="relative flex-1 w-full bg-[var(--primary-text)] overflow-hidden min-h-0">
                    <img
                      src={resolveAsset(project.primaryImage)}
                      alt={project.imageAlt}
                      loading="lazy"
                      className="w-full h-full object-cover opacity-85 group-hover:opacity-100 group-hover:scale-105 transition-all duration-300"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#090B0E]/85 via-[#090B0E]/20 to-transparent"
                    />

                    {/* Index & Status Tag */}
                    <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
                      <span
                        className={`px-1.5 py-0.5 font-mono text-[9px] font-bold rounded-sm ${
                          isFront
                            ? 'bg-[var(--accent)] text-white'
                            : 'bg-[#090B0E]/80 text-[#F2F4F7] border border-white/20'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      {!isCompact && (
                        <span className="px-1.5 py-0.5 bg-[#090B0E]/80 text-[#DCE2E8] font-mono text-[8px] font-semibold uppercase tracking-wider rounded-sm truncate">
                          {project.status}
                        </span>
                      )}
                    </div>

                    {/* Bottom overlay title on compact cards */}
                    {isCompact && (
                      <div className="absolute bottom-1.5 left-2 right-2">
                        <div className="font-sans text-[11px] font-bold text-white leading-tight truncate">
                          {project.shortName}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Desktop/Tablet Card Caption Footer */}
                  {!isCompact && (
                    <div className="px-3 py-2.5 bg-[var(--surface)] border-t border-[var(--border)] flex flex-col justify-between shrink-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-sans text-[13px] font-bold text-[var(--primary-text)] leading-tight truncate group-hover:text-[var(--accent)] transition-colors">
                          {project.shortName}
                        </h3>
                        <ArrowUpRight
                          className={`w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                            isFront ? 'text-[var(--accent)]' : 'text-[var(--muted)]'
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2 font-mono text-[9px] text-[var(--muted)] uppercase">
                        <span className="truncate">{project.technologies.slice(0, 2).join(' · ')}</span>
                        <span className={isFront ? 'text-[var(--accent)] font-bold shrink-0' : 'shrink-0'}>
                          OPEN
                        </span>
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Orbit Controls + Active Project Quick Preview Strip */}
          <div className="border-t border-[var(--border-strong)] bg-[#DCE2E8]/85 px-4 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Prev / Play-Pause / Next / Index Dots */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous project in orbit"
                className="w-10 h-10 rounded-sm bg-[var(--surface)] border border-[var(--border-strong)] text-[var(--primary-text)] hover:border-[var(--accent)] hover:text-[var(--accent)] flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsPaused((prev) => !prev)}
                aria-pressed={isPaused}
                aria-label={isPaused ? 'Resume orbit animation' : 'Pause orbit animation'}
                className={`h-10 px-3.5 rounded-sm border font-mono text-[10px] font-bold uppercase tracking-[0.12em] flex items-center gap-1.5 transition-colors ${
                  isPaused
                    ? 'bg-[var(--accent)] border-[var(--accent-deep)] text-white hover:bg-[var(--accent-hover)]'
                    : 'bg-[var(--surface)] border-[var(--border-strong)] text-[var(--primary-text)] hover:border-[var(--accent)]'
                }`}
              >
                {isPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>Resume</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleNext}
                aria-label="Next project in orbit"
                className="w-10 h-10 rounded-sm bg-[var(--surface)] border border-[var(--border-strong)] text-[var(--primary-text)] hover:border-[var(--accent)] hover:text-[var(--accent)] flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              {/* Step Pips */}
              <div className="flex items-center gap-1.5 sm:pl-2" role="tablist" aria-label="Jump to project">
                {projects.map((p, idx) => {
                  const selected = idx === activeIndex;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-label={`Rotate to ${p.shortName}`}
                      onClick={() => rotateToIndex(idx)}
                      className={`h-2.5 rounded-full transition-all border ${
                        selected
                          ? 'w-7 bg-[var(--accent)] border-[var(--accent-deep)]'
                          : 'w-2.5 bg-[#87919D]/65 border-[var(--border-strong)] hover:bg-[var(--primary-text)]'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Active / Hovered Project Preview Metadata & Open Action */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 md:justify-end min-w-0">
              <div className="min-w-0 text-left sm:text-right">
                <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent)] font-bold">
                  {spotlightProject.number} · {spotlightProject.category}
                </div>
                <div className="font-sans text-sm sm:text-[15px] font-bold text-[var(--primary-text)] truncate">
                  {spotlightProject.title}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectProject(spotlightProject)}
                className="h-10 px-4 rounded-sm bg-[var(--primary-text)] hover:bg-[var(--accent)] text-[var(--surface)] font-mono text-[10px] font-bold uppercase tracking-[0.12em] flex items-center justify-center gap-1.5 transition-colors shrink-0"
              >
                <span>Case Study</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Dedicated Below-Orbit Editorial Spotlight (Especially great on Mobile 320-430px & Quick Scanning) */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-8 bg-[var(--surface)] border border-[var(--border-strong)] p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5 max-w-2xl">
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)] font-bold">
                  FRONT-SLOT DOSSIER · {spotlightProject.yearTag}
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-[var(--primary-text)] tracking-tight leading-snug">
                  {spotlightProject.title}
                </h3>
                <p className="text-sm text-[var(--secondary-text)] leading-relaxed">
                  {spotlightProject.tagline}
                </p>
              </div>
              <span className="px-2.5 py-1 bg-[var(--bg)] border border-[var(--border-strong)] font-mono text-[10px] font-bold uppercase text-[var(--primary-text)] rounded-sm shrink-0">
                {spotlightProject.status}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border)]">
              <div className="flex flex-wrap gap-1.5">
                {spotlightProject.technologies.map((tech) => (
                  <span
                    key={tech}
                    className="px-2 py-1 bg-[var(--bg)] border border-[var(--border)] font-mono text-[10px] font-semibold text-[var(--primary-text)] rounded-sm"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {spotlightProject.repoUrl && (
                  <a
                    href={spotlightProject.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-9 px-3 rounded-sm border border-[var(--border-strong)] bg-[var(--bg)] hover:border-[var(--accent)] hover:text-[var(--accent)] text-[var(--primary-text)] font-mono text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
                  >
                    <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>GitHub</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onSelectProject(spotlightProject)}
                  className="h-9 px-3.5 rounded-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-mono text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>Read Case Study</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Quick Index List of all 6 Projects */}
          <div className="lg:col-span-4 bg-[var(--surface)] border border-[var(--border-strong)] divide-y divide-[var(--border)]">
            <div className="px-4 py-2.5 bg-[#DCE2E8]/60 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--muted)] flex items-center justify-between">
              <span>DIRECT INDEX</span>
              <span>{count} ITEMS</span>
            </div>
            {projects.map((p, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    rotateToIndex(idx);
                    onSelectProject(p);
                  }}
                  onMouseEnter={() => rotateToIndex(idx)}
                  className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'bg-[var(--bg)] text-[var(--primary-text)]'
                      : 'text-[var(--secondary-text)] hover:bg-[#DCE2E8]/60'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`font-mono text-[10px] font-bold shrink-0 ${
                        isSelected ? 'text-[var(--accent)]' : 'text-[var(--muted)]'
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-xs font-semibold truncate">{p.shortName}</span>
                  </span>
                  <ArrowUpRight
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isSelected ? 'text-[var(--accent)]' : 'text-[var(--muted-dark)]'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
