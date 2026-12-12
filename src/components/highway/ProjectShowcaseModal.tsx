import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  ExternalLink,
  GitBranch,
  Layers,
  CheckCircle2,
  ShieldCheck,
  Image as ImageIcon,
  Network,
  Globe
} from 'lucide-react';
import { projectsData } from '../../data/projects';
import { ProjectItem, ArchitectureType } from '../../types';

export interface ProjectShowcaseModalProps {
  onClose: () => void;
  initialProjectId?: string;
}

const baseUrl = import.meta.env.BASE_URL || '/';
const assetUrl = (path: string) => `${baseUrl}${path.replace(/^\//, '')}`;

interface ProjectMediaMeta {
  primaryImage: string;
  imageAlt: string;
  galleryCaption: string;
  workflowSteps: { step: string; detail: string }[];
}

const PROJECT_MEDIA_MAP: Record<string, ProjectMediaMeta> = {
  'rda-lorrybook': {
    primaryImage: 'assets/portfolio/billboards/km4a-lorrybook-telemetry.jpg',
    imageAlt: 'LorryBook / RDA Fleet Dispatch Telemetry Preview',
    galleryCaption: 'Event-driven dispatch workflow & geofenced fleet queue schematic',
    workflowSteps: [
      { step: '01 · Gate In', detail: 'Driver check-in & GPS boundary check' },
      { step: '02 · Queue', detail: 'PostgreSQL availability indexing' },
      { step: '03 · Dispatch', detail: 'FastAPI role-gated route assignment' },
      { step: '04 · Trip Log', detail: 'Digital POD receipt reconciliation' }
    ]
  },
  'hr-recruitment-suite': {
    primaryImage: 'assets/portfolio/billboards/km4b-nexusats-telemetry.jpg',
    imageAlt: 'NexusATS Recruitment Pipeline Preview',
    galleryCaption: 'Structured resume tokenization & blind identifier masking pipeline',
    workflowSteps: [
      { step: '01 · Ingest', detail: 'JSON Schema validation on intake' },
      { step: '02 · Tokenize', detail: 'Python skill taxonomy extraction' },
      { step: '03 · Sanitize', detail: 'Mask demographic & PII headers' },
      { step: '04 · Triage', detail: 'Stage-gate candidate scoring' }
    ]
  },
  'recall-ai': {
    primaryImage: 'assets/portfolio/billboards/km4c-recallai-telemetry.jpg',
    imageAlt: 'Recall AI Contextual Retrieval Architecture Preview',
    galleryCaption: 'Offline RAG document segmentation & local vector lookup architecture',
    workflowSteps: [
      { step: '01 · Segment', detail: 'Sliding-window overlapping chunks' },
      { step: '02 · Embed', detail: 'Local semantic vector indexing' },
      { step: '03 · Retrieve', detail: 'Top-k similarity context lookup' },
      { step: '04 · Answer', detail: 'Grounded reference synthesis' }
    ]
  },
  'python-security-automation': {
    primaryImage: 'assets/cybersecurity/cyber-soc-threat-command.jpg',
    imageAlt: 'Python Security & Log Automation Telemetry Preview',
    galleryCaption: 'Regex-driven auth log parsing & repeated failure probe detection',
    workflowSteps: [
      { step: '01 · Tail', detail: 'Read syslog & auth event stream' },
      { step: '02 · Parse', detail: 'Precompiled regex classification' },
      { step: '03 · Threshold', detail: 'Count repeated failed probes' },
      { step: '04 · Export', detail: 'Structured JSON / CSV triage report' }
    ]
  },
  'web-sec-testing': {
    primaryImage: 'assets/backgrounds/jarvis-holographic-lab.jpg',
    imageAlt: 'Web Application Security Testing Lab Preview',
    galleryCaption: 'Controlled OWASP Top 10 audit & mitigation lab workflow',
    workflowSteps: [
      { step: '01 · Scope', detail: 'Permissioned DVWA / PortSwigger lab' },
      { step: '02 · Intercept', detail: 'Burp / ZAP HTTP request inspection' },
      { step: '03 · Verify', detail: 'Reproduce SQLi, XSS, auth flaws' },
      { step: '04 · Remediate', detail: 'Parameterized SQL & sanitization' }
    ]
  },
  'ctf-challenge-practice': {
    primaryImage: 'assets/ai-interface/san-ai-keynote-telemetry.jpg',
    imageAlt: 'CTF & Cryptography Lab Overview Preview',
    galleryCaption: 'Collegiate Cybersecurity Club CTF reconnaissance & decoding workflow',
    workflowSteps: [
      { step: '01 · Recon', detail: 'Service & port enumeration (Nmap)' },
      { step: '02 · Capture', detail: 'Wireshark packet stream review' },
      { step: '03 · Decode', detail: 'Cipher & Base64/XOR inspection' },
      { step: '04 · Document', detail: 'Writeups & defensive notes' }
    ]
  }
};

const ArchitectureWorkflowDiagram: React.FC<{
  project: ProjectItem;
  steps: { step: string; detail: string }[];
  archType: ArchitectureType;
}> = ({ project, steps, archType }) => {
  return (
    <div
      className="rounded-xl bg-[#090B0E] border border-[rgba(9,11,14,0.2)] p-4 text-[#F2F4F7]"
      aria-label={`Architecture workflow for ${project.title}`}
    >
      <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-white/10">
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#E85D68]">
          WORKFLOW ARCHITECTURE // {archType.toUpperCase()}
        </span>
        <span className="font-mono text-[10px] text-[#C9D0D8] uppercase">4-STAGE PIPELINE</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {steps.map((item, idx) => (
          <div
            key={item.step}
            className="relative rounded-lg bg-[#14181F] border border-white/12 p-3 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-1.5 mb-1.5">
              <span className="font-mono text-[11px] font-extrabold text-[#F2F4F7] uppercase tracking-tight">
                {item.step}
              </span>
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${idx === 1 ? 'bg-[#C62836]' : 'bg-[#DCE2E8]'}`}
                aria-hidden="true"
              />
            </div>
            <p className="text-[11px] text-[#C9D0D8] leading-snug">{item.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ProjectShowcaseModal: React.FC<ProjectShowcaseModalProps> = ({
  onClose,
  initialProjectId
}) => {
  const orderedProjects = [...projectsData].sort((a, b) => a.order - b.order);
  const defaultIdx = initialProjectId
    ? Math.max(0, orderedProjects.findIndex((p) => p.id === initialProjectId))
    : 0;
  const [selectedIndex, setSelectedIndex] = useState(defaultIdx);
  const [visualTab, setVisualTab] = useState<'screenshot' | 'architecture'>('screenshot');
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const activeProject = orderedProjects[selectedIndex] || orderedProjects[0];
  const mediaMeta = PROJECT_MEDIA_MAP[activeProject.id] || PROJECT_MEDIA_MAP['rda-lorrybook'];

  useEffect(() => {
    const t = window.setTimeout(() => closeButtonRef.current?.focus(), 40);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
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
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const statusTone =
    activeProject.status === 'Completed'
      ? 'bg-[#090B0E] text-white border-[#090B0E]'
      : activeProject.status === 'In development'
      ? 'bg-[#C62836] text-white border-[#9B1C28]'
      : 'bg-[#F2F4F7] text-[#090B0E] border-[rgba(9,11,14,0.24)]';

  return (
    <div
      onClick={onClose}
      className="pointer-events-auto fixed inset-0 z-50 bg-[#090B0E]/60 flex items-center justify-center p-3 sm:p-6"
    >
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Engineering Projects Showcase"
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-5xl max-h-[88dvh] flex flex-col rounded-2xl bg-[#DCE2E8] border border-[rgba(9,11,14,0.24)] shadow-[0_24px_64px_rgba(9,11,14,0.36)] overflow-hidden text-[#090B0E] font-sans"
      >
        {/* Top Accent Strip */}
        <div className="h-1 w-full bg-[#C62836] shrink-0" />

        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#F2F4F7] border-b border-[rgba(9,11,14,0.14)] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-[#C62836] uppercase tracking-wider">
              <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>CHAPTER 04 // ENGINEERING PROJECT SHOWCASE</span>
            </div>
            <h2 className="text-sm sm:text-xl font-black uppercase tracking-tight text-[#090B0E] leading-snug">
              Verified Systems, Tooling & Lab Architectures
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-[#DCE2E8] hover:bg-[#C62836] hover:text-white active:scale-[0.96] text-[#090B0E] border border-[rgba(9,11,14,0.18)] transition-colors shrink-0"
            aria-label="Close project showcase"
            title="Close showcase (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Project Selector Tabs */}
        <div
          role="tablist"
          aria-label="Select project case study"
          className="px-4 sm:px-6 py-2.5 bg-[#DCE2E8] border-b border-[rgba(9,11,14,0.14)] flex items-center gap-2 overflow-x-auto shrink-0"
        >
          {orderedProjects.map((project, idx) => {
            const isSelected = idx === selectedIndex;
            const shortTitle = project.title.split('—')[0].trim();
            return (
              <button
                key={project.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedIndex(idx)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg font-mono text-[11px] font-bold whitespace-nowrap border transition-colors active:scale-[0.96] ${
                  isSelected
                    ? 'bg-[#090B0E] text-white border-[#090B0E]'
                    : 'bg-[#F2F4F7] text-[#090B0E] border-[rgba(9,11,14,0.16)] hover:border-[#C62836] hover:text-[#C62836]'
                }`}
              >
                <span className={isSelected ? 'text-[#E85D68] mr-1.5' : 'text-[#C62836] mr-1.5'}>
                  {String(idx + 1).padStart(2, '0')}
                </span>
                {shortTitle}
              </button>
            );
          })}
        </div>

        {/* Main Scrollable Project Detail Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4">
          {/* Summary Banner Card */}
          <div className="rounded-xl bg-[#F2F4F7] border border-[rgba(9,11,14,0.14)] p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#4E5763]">
                  {activeProject.number} · {activeProject.category}
                </div>
                <h3 className="text-lg sm:text-2xl font-black text-[#090B0E] leading-tight">
                  {activeProject.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#171B20] leading-relaxed font-medium">
                  {activeProject.tagline}
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full font-mono text-[11px] font-bold uppercase border shrink-0 ${statusTone}`}>
                Status: {activeProject.status}
              </span>
            </div>

            {/* External Action Links */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {activeProject.repoUrl ? (
                <a
                  href={activeProject.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[38px] px-3.5 py-2 rounded-lg bg-[#090B0E] hover:bg-[#171B20] active:scale-[0.96] text-white font-mono text-xs font-bold inline-flex items-center gap-2 transition-colors"
                >
                  <GitBranch className="w-3.5 h-3.5 text-[#E85D68]" aria-hidden="true" />
                  <span>GitHub Repository</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              ) : (
                <span className="min-h-[38px] px-3.5 py-2 rounded-lg bg-[#DCE2E8] border border-[rgba(9,11,14,0.16)] text-[#171B20] font-mono text-xs font-bold inline-flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#C62836]" aria-hidden="true" />
                  <span>Repository: Controlled Lab Environment</span>
                </span>
              )}

              {activeProject.demoUrl ? (
                <a
                  href={activeProject.demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[38px] px-3.5 py-2 rounded-lg bg-[#C62836] hover:bg-[#A61F2B] active:scale-[0.96] text-white font-mono text-xs font-bold inline-flex items-center gap-2 transition-colors"
                >
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Live Demo</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              ) : (
                <span className="min-h-[38px] px-3 py-2 rounded-lg bg-[#DCE2E8] border border-[rgba(9,11,14,0.14)] text-[#4E5763] font-mono text-[11px] font-semibold inline-flex items-center">
                  Live Demo: Local / Conceptual Prototype (No public deployment)
                </span>
              )}
            </div>
          </div>

          {/* Interactive Media Switcher: Screenshot Gallery / Architecture Diagram */}
          <div className="rounded-xl bg-[#F2F4F7] border border-[rgba(9,11,14,0.14)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#090B0E]">
                Visual Documentation & System Workflow
              </span>
              <div className="inline-flex rounded-lg bg-[#DCE2E8] p-1 border border-[rgba(9,11,14,0.14)]">
                <button
                  type="button"
                  onClick={() => setVisualTab('screenshot')}
                  aria-pressed={visualTab === 'screenshot'}
                  className={`min-h-[32px] px-3 py-1 rounded-md font-mono text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors ${
                    visualTab === 'screenshot'
                      ? 'bg-[#090B0E] text-white'
                      : 'text-[#171B20] hover:text-[#C62836]'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" /> Screenshot
                </button>
                <button
                  type="button"
                  onClick={() => setVisualTab('architecture')}
                  aria-pressed={visualTab === 'architecture'}
                  className={`min-h-[32px] px-3 py-1 rounded-md font-mono text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors ${
                    visualTab === 'architecture'
                      ? 'bg-[#090B0E] text-white'
                      : 'text-[#171B20] hover:text-[#C62836]'
                  }`}
                >
                  <Network className="w-3.5 h-3.5" aria-hidden="true" /> Workflow Diagram
                </button>
              </div>
            </div>

            {visualTab === 'screenshot' ? (
              <figure className="space-y-2">
                <div className="w-full aspect-video max-h-[260px] rounded-lg overflow-hidden bg-[#090B0E] border border-[rgba(9,11,14,0.16)] flex items-center justify-center">
                  <img
                    src={assetUrl(mediaMeta.primaryImage)}
                    alt={mediaMeta.imageAlt}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <figcaption className="text-[11px] font-mono text-[#4E5763]">
                  {mediaMeta.galleryCaption}
                </figcaption>
              </figure>
            ) : (
              <ArchitectureWorkflowDiagram
                project={activeProject}
                steps={mediaMeta.workflowSteps}
                archType={activeProject.architectureType}
              />
            )}
          </div>

          {/* Problem Statement & Proposed Solution Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#F2F4F7] border border-[rgba(9,11,14,0.14)] border-l-4 border-l-[#090B0E] p-4 space-y-1.5">
              <h4 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#090B0E]">
                Problem Statement
              </h4>
              <p className="text-xs sm:text-sm text-[#171B20] leading-relaxed">{activeProject.problem}</p>
            </div>

            <div className="rounded-xl bg-[#F2F4F7] border border-[rgba(9,11,14,0.14)] border-l-4 border-l-[#C62836] p-4 space-y-1.5">
              <h4 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#C62836]">
                Proposed Solution
              </h4>
              <p className="text-xs sm:text-sm text-[#171B20] leading-relaxed">{activeProject.solution}</p>
            </div>
          </div>

          {/* Technologies & Key Features Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#F2F4F7] border border-[rgba(9,11,14,0.14)] p-4 space-y-2.5">
              <h4 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#090B0E]">
                Technologies Used
              </h4>
              <div className="flex flex-wrap gap-2">
                {activeProject.technologies.map((tech) => (
                  <span
                    key={tech}
                    className="px-2.5 py-1 rounded-md bg-[#DCE2E8] border border-[rgba(9,11,14,0.14)] font-mono text-[11px] font-bold text-[#090B0E]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
              {activeProject.contribution && (
                <p className="pt-2 border-t border-[rgba(9,11,14,0.1)] text-xs text-[#171B20] leading-relaxed">
                  <strong className="font-bold text-[#090B0E]">Contribution:</strong> {activeProject.contribution}
                </p>
              )}
            </div>

            <div className="rounded-xl bg-[#F2F4F7] border border-[rgba(9,11,14,0.14)] p-4 space-y-2.5">
              <h4 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#090B0E]">
                Key Engineering Features
              </h4>
              <ul className="space-y-1.5">
                {(activeProject.keyFeatures || []).map((feat) => (
                  <li key={feat} className="flex items-start gap-2 text-xs text-[#171B20] leading-relaxed">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#C62836] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Honest Verification Note */}
          <div className="rounded-xl bg-[#F2F4F7] border border-[rgba(9,11,14,0.14)] px-4 py-3 text-[11px] font-mono text-[#171B20] flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-[#C62836] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong className="text-[#090B0E]">Verification Note:</strong> {activeProject.evidenceNote}
            </span>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
