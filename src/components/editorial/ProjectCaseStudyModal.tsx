import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  X,
  GitBranch,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Globe,
  Network,
  Image as ImageIcon,
  ArrowRight
} from 'lucide-react';
import { ProjectCaseStudy, resolveAsset } from '../../data/projectCaseStudies';
import { EDITORIAL_EASE, ReticleCorners } from './MotionPrimitives';

export interface ProjectCaseStudyModalProps {
  project: ProjectCaseStudy | null;
  allProjects: ProjectCaseStudy[];
  onClose: () => void;
  onSelectProject: (project: ProjectCaseStudy) => void;
}

export const ProjectCaseStudyModal: React.FC<ProjectCaseStudyModalProps> = ({
  project,
  allProjects,
  onClose,
  onSelectProject
}) => {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [activeStage, setActiveStage] = useState(0);
  const [showSecondaryImg, setShowSecondaryImg] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    setActiveStage(0);
    setShowSecondaryImg(false);
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = window.setTimeout(() => closeBtnRef.current?.focus(), 40);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [project, onClose]);

  if (!project) return null;

  const idx = allProjects.findIndex((p) => p.id === project.id);
  const prevProject = allProjects[(idx - 1 + allProjects.length) % allProjects.length];
  const nextProject = allProjects[(idx + 1) % allProjects.length];
  const isSerifHero = project.layoutVariant === 'retrieval' || project.layoutVariant === 'lab';
  const isDarkHeader = project.layoutVariant === 'terminal' || project.layoutVariant === 'audit';

  const statusClasses =
    project.status === 'Completed'
      ? 'bg-[var(--primary-text)] text-[var(--surface)] border-[var(--primary-text)]'
      : project.status === 'In development'
      ? 'bg-[var(--accent)] text-white border-[var(--accent-deep)]'
      : 'bg-[var(--bg)] text-[var(--primary-text)] border-[var(--border-strong)]';

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-[#090B0E]/65 backdrop-blur-[2px]"
        onClick={onClose}
      >
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="case-study-title"
          onClick={(e) => e.stopPropagation()}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.98 }}
          transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
          className="relative w-full max-w-5xl max-h-[92dvh] flex flex-col bg-[var(--bg)] border border-[var(--border-strong)] shadow-[0_28px_80px_rgba(9,11,14,0.42)] overflow-hidden text-[var(--primary-text)]"
        >
          <div className="h-[3px] w-full bg-[var(--accent)] shrink-0" />

          {/* Top Bar */}
          <div className="px-4 sm:px-6 py-3 bg-[var(--surface)] border-b border-[var(--border-strong)] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em]">
              <span className="font-bold text-[var(--accent)]">CASE {project.number}</span>
              <span className="text-[var(--muted-dark)] hidden sm:inline">//</span>
              <span className="text-[var(--secondary-text)] font-semibold truncate">
                {project.layoutVariant.toUpperCase()} VIEW
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onSelectProject(prevProject)}
                className="w-9 h-9 rounded-sm bg-[var(--bg)] border border-[var(--border-strong)] text-[var(--primary-text)] hover:border-[var(--accent)] hover:text-[var(--accent)] flex items-center justify-center transition-colors"
                aria-label={`Previous case study: ${prevProject.shortName}`}
                title={`Previous: ${prevProject.shortName}`}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onSelectProject(nextProject)}
                className="w-9 h-9 rounded-sm bg-[var(--bg)] border border-[var(--border-strong)] text-[var(--primary-text)] hover:border-[var(--accent)] hover:text-[var(--accent)] flex items-center justify-center transition-colors"
                aria-label={`Next case study: ${nextProject.shortName}`}
                title={`Next: ${nextProject.shortName}`}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-sm bg-[var(--primary-text)] hover:bg-[var(--accent)] text-[var(--surface)] flex items-center justify-center transition-colors ml-1"
                aria-label="Close case study"
                title="Close (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto overscroll-contain custom-scrollbar">
            {/* Individual Layout Identity Header */}
            <div
              className={`relative px-5 sm:px-8 py-6 sm:py-8 border-b border-[var(--border-strong)] ${
                isDarkHeader
                  ? 'bg-[var(--primary-text)] text-[var(--surface)]'
                  : 'bg-[var(--surface)] text-[var(--primary-text)]'
              }`}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
                <div className="lg:col-span-8 space-y-3">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em]">
                    <span className={`px-2.5 py-1 border rounded-sm font-bold ${statusClasses}`}>
                      {project.status}
                    </span>
                    <span className={isDarkHeader ? 'text-[#C9D0D8]' : 'text-[var(--muted)]'}>
                      {project.category}
                    </span>
                  </div>

                  <h2
                    id="case-study-title"
                    className={`leading-[1.02] tracking-[-0.03em] ${
                      isSerifHero
                        ? 'font-serif italic font-normal text-[clamp(1.9rem,4vw,3.1rem)]'
                        : 'font-sans font-black text-[clamp(1.65rem,3.6vw,2.75rem)]'
                    }`}
                  >
                    {project.title}
                  </h2>

                  <p
                    className={`text-sm sm:text-[15px] leading-relaxed max-w-2xl ${
                      isDarkHeader ? 'text-[#DCE2E8]' : 'text-[var(--secondary-text)]'
                    }`}
                  >
                    {project.tagline}
                  </p>
                </div>

                {/* Actions column */}
                <div className="lg:col-span-4 flex flex-col gap-2 lg:items-end">
                  {project.repoUrl ? (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full lg:w-auto h-10 px-4 rounded-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-mono text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>GitHub Repository</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  ) : (
                    <span
                      className={`w-full lg:w-auto h-10 px-3.5 rounded-sm border font-mono text-[10px] font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 ${
                        isDarkHeader
                          ? 'border-white/20 text-[#DCE2E8]'
                          : 'border-[var(--border-strong)] bg-[var(--bg)] text-[var(--secondary-text)]'
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                      <span>Controlled Lab Repository</span>
                    </span>
                  )}

                  {project.demoUrl ? (
                    <a
                      href={project.demoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full lg:w-auto h-10 px-4 rounded-sm bg-[var(--primary-text)] hover:bg-[var(--accent)] text-white font-mono text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Live Demo</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  ) : (
                    <span
                      className={`font-mono text-[10px] uppercase tracking-wider ${
                        isDarkHeader ? 'text-[#87919D]' : 'text-[var(--muted)]'
                      }`}
                    >
                      Live demo: Not publicly deployed
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-8 space-y-6">
              {/* Objective Banner */}
              <div className="bg-[var(--surface)] border border-[var(--border-strong)] border-l-4 border-l-[var(--accent)] p-4 sm:p-5">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--accent)] mb-1.5">
                  Project Objective
                </div>
                <p className="font-serif italic text-lg sm:text-xl leading-snug text-[var(--primary-text)]">
                  “{project.objective}”
                </p>
              </div>

              {/* Screenshot Preview Switcher + Problem / Solution */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div
                  className={`${
                    project.layoutVariant === 'dispatch' ? 'lg:col-span-7' : 'lg:col-span-6'
                  } relative bg-[var(--surface)] border border-[var(--border-strong)] p-3`}
                >
                  <ReticleCorners />
                  <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[var(--border)] font-mono text-[10px] uppercase tracking-wider">
                    <span className="inline-flex items-center gap-1.5 text-[var(--primary-text)] font-bold">
                      <ImageIcon className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                      <span>Visual Plate {showSecondaryImg ? '02' : '01'} / 02</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowSecondaryImg((prev) => !prev)}
                      className="px-2 py-1 rounded-sm bg-[var(--bg)] border border-[var(--border-strong)] text-[var(--primary-text)] hover:border-[var(--accent)] hover:text-[var(--accent)] font-bold transition-colors"
                    >
                      {showSecondaryImg ? 'View Primary' : 'Next Visual →'}
                    </button>
                  </div>
                  <div className="aspect-video w-full overflow-hidden bg-[var(--primary-text)] border border-[var(--border)]">
                    <img
                      src={resolveAsset(showSecondaryImg ? project.secondaryImage : project.primaryImage)}
                      alt={project.imageAlt}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="mt-2 font-mono text-[10px] text-[var(--muted)] leading-snug">
                    {project.imageCaption}
                  </p>
                </div>

                <div
                  className={`${
                    project.layoutVariant === 'dispatch' ? 'lg:col-span-5' : 'lg:col-span-6'
                  } space-y-4`}
                >
                  <div className="bg-[var(--surface)] border border-[var(--border-strong)] p-4 sm:p-5">
                    <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--primary-text)] pb-2 mb-2 border-b border-[var(--border)]">
                      01 // Problem Addressed
                    </div>
                    <p className="text-sm text-[var(--secondary-text)] leading-relaxed">
                      {project.problem}
                    </p>
                  </div>

                  <div className="bg-[var(--surface)] border border-[var(--border-strong)] p-4 sm:p-5">
                    <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--accent)] pb-2 mb-2 border-b border-[var(--border)]">
                      02 // Engineered Solution
                    </div>
                    <p className="text-sm text-[var(--secondary-text)] leading-relaxed">
                      {project.solution}
                    </p>
                  </div>
                </div>
              </div>

              {/* Interactive Technical Architecture Diagram */}
              <div className="bg-[var(--primary-text)] text-[var(--surface)] border border-[var(--primary-text)] p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-white/15">
                  <div className="flex items-center gap-2 font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--accent-signal)]">
                    <Network className="w-4 h-4" aria-hidden="true" />
                    <span>Interactive Technical Architecture // {project.architectureType}</span>
                  </div>
                  <span className="font-mono text-[10px] text-[#C9D0D8] uppercase">
                    Select any stage to inspect
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {project.architectureStages.map((stage, i) => {
                    const selected = activeStage === i;
                    return (
                      <button
                        key={stage.code}
                        type="button"
                        onClick={() => setActiveStage(i)}
                        className={`relative text-left p-3.5 rounded-sm border transition-all ${
                          selected
                            ? 'bg-[#171B20] border-[var(--accent)] shadow-[0_0_0_1px_var(--accent)]'
                            : 'bg-[#171B20]/60 border-white/15 hover:border-white/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-mono text-[10px] font-bold text-[var(--accent-signal)]">
                            {stage.code}
                          </span>
                          {i < project.architectureStages.length - 1 && (
                            <ArrowRight className="w-3.5 h-3.5 text-[#87919D] hidden lg:block" aria-hidden="true" />
                          )}
                        </div>
                        <div className="font-sans text-sm font-bold text-white leading-tight">
                          {stage.name}
                        </div>
                        <div className="font-mono text-[10px] text-[#C9D0D8] mt-1">
                          {stage.tech}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Selected stage animated detail bar */}
                <motion.div
                  key={`${project.id}-${activeStage}`}
                  initial={reduced ? undefined : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="mt-4 pt-3.5 border-t border-white/15 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="text-xs sm:text-sm text-[#DCE2E8] leading-relaxed">
                    <strong className="font-mono text-[var(--accent-signal)] mr-2 uppercase">
                      {project.architectureStages[activeStage].name}:
                    </strong>
                    {project.architectureStages[activeStage].detail}
                  </div>
                  <span className="px-2.5 py-1 bg-white/10 border border-white/20 rounded-sm font-mono text-[10px] text-white font-semibold">
                    {project.architectureStages[activeStage].tech}
                  </span>
                </motion.div>
              </div>

              {/* Implemented Functionality & Stack */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                <div className="md:col-span-7 bg-[var(--surface)] border border-[var(--border-strong)] p-4 sm:p-5">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--primary-text)] pb-2.5 mb-3 border-b border-[var(--border)]">
                    03 // Implemented Functionality
                  </div>
                  <ul className="space-y-2.5">
                    {(project.keyFeatures || []).map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5 text-sm text-[var(--secondary-text)] leading-relaxed">
                        <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="md:col-span-5 bg-[var(--surface)] border border-[var(--border-strong)] p-4 sm:p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--primary-text)] pb-2.5 mb-3 border-b border-[var(--border)]">
                      04 // Technology Stack
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {project.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="px-2.5 py-1 bg-[var(--bg)] border border-[var(--border-strong)] font-mono text-[11px] font-bold text-[var(--primary-text)] rounded-sm"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  {project.contribution && (
                    <div className="pt-3 border-t border-[var(--border)]">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                        Verified Contribution
                      </div>
                      <p className="text-xs text-[var(--secondary-text)] leading-relaxed">
                        {project.contribution}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Verification Provenance */}
              <div className="bg-[var(--surface)] border border-[var(--border-strong)] p-4 flex items-start gap-3 font-mono text-[11px] text-[var(--secondary-text)]">
                <ShieldCheck className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-[var(--primary-text)]">Evidence &amp; Scope:</strong> {project.evidenceNote}
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Case Study Traversal Bar */}
          <div className="px-4 sm:px-6 py-3 bg-[var(--surface)] border-t border-[var(--border-strong)] flex items-center justify-between gap-3 shrink-0 font-mono text-[10px] sm:text-[11px] uppercase">
            <button
              type="button"
              onClick={() => onSelectProject(prevProject)}
              className="flex items-center gap-1.5 text-[var(--primary-text)] hover:text-[var(--accent)] font-bold transition-colors truncate"
            >
              <ChevronLeft className="w-4 h-4 shrink-0" />
              <span className="truncate">{prevProject.shortName}</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectProject(nextProject)}
              className="flex items-center gap-1.5 text-[var(--primary-text)] hover:text-[var(--accent)] font-bold transition-colors truncate"
            >
              <span className="truncate">{nextProject.shortName}</span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
