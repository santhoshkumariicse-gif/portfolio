import React, { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, CheckCircle2, Plus, Minus } from 'lucide-react';
import { servicesData, ServiceItem } from '../../data/services';
import { ProjectCaseStudy } from '../../data/projectCaseStudies';
import { EDITORIAL_EASE, ReticleCorners, RevealBlock, SectionIndexHeader } from './MotionPrimitives';

export interface ServicesEditorialProps {
  projects: ProjectCaseStudy[];
  onOpenProject: (project: ProjectCaseStudy) => void;
}

const ServiceArchitectureBlueprint: React.FC<{ service: ServiceItem }> = ({ service }) => {
  const reduced = useReducedMotion();
  return (
    <div className="bg-[var(--primary-text)] text-[var(--surface)] p-4 sm:p-5 border border-[var(--primary-text)]">
      <div className="flex items-center justify-between font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.16em] text-[#C9D0D8] pb-3 mb-4 border-b border-white/15">
        <span>BLUEPRINT // {service.index}</span>
        <span className="text-[var(--accent-signal)] font-bold">EXECUTION FLOW</span>
      </div>

      {/* Animated SVG connecting line + node cards */}
      <div className="relative">
        <svg
          aria-hidden="true"
          viewBox="0 0 600 18"
          className="hidden sm:block w-full h-4 mb-2"
          preserveAspectRatio="none"
        >
          <line x1="30" y1="9" x2="570" y2="9" stroke="rgba(220,226,232,0.22)" strokeWidth="1.5" strokeDasharray="5 5" />
          <motion.line
            key={service.id}
            x1="30"
            y1="9"
            x2="570"
            y2="9"
            stroke="#C62836"
            strokeWidth="2"
            initial={reduced ? { pathLength: 1 } : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.7, ease: EDITORIAL_EASE }}
          />
          {[30, 210, 390, 570].map((cx) => (
            <circle key={cx} cx={cx} cy="9" r="3.5" fill="#F2F4F7" stroke="#C62836" strokeWidth="1.5" />
          ))}
        </svg>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {service.architectureNodes.map((node, i) => (
            <div
              key={node.label}
              className="p-2.5 bg-[#171B20] border border-white/15 rounded-sm flex flex-col justify-between"
            >
              <span className="font-mono text-[9px] text-[var(--accent-signal)] font-bold">
                0{i + 1}
              </span>
              <span className="font-sans text-xs font-bold text-white mt-1 leading-tight">
                {node.label}
              </span>
              <span className="font-mono text-[9px] text-[#C9D0D8] mt-0.5 truncate">
                {node.sub}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ServicesEditorial: React.FC<ServicesEditorialProps> = ({
  projects,
  onOpenProject
}) => {
  const [activeId, setActiveId] = useState<string>(servicesData[0].id);
  const reduced = useReducedMotion();

  const activeService = servicesData.find((s) => s.id === activeId) || servicesData[0];
  const relatedProjects = projects.filter((p) => activeService.relatedProjectIds.includes(p.id));

  return (
    <section
      id="services"
      aria-labelledby="services-heading"
      className="py-16 sm:py-24 overflow-x-clip border-b border-[var(--border-strong)]"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <SectionIndexHeader
          number="02"
          label="CAPABILITIES // EDITORIAL INDEX"
          title={
            <span id="services-heading">
              Five Disciplines, <span className="font-serif italic font-normal text-[var(--accent)]">One</span> Engineering Standard
            </span>
          }
          description="Practical software, automation, and security-minded development capabilities grounded directly in verified skills and coursework — structured as an interactive technical index rather than pricing cards."
        />

        <RevealBlock className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LEFT 6 COLUMNS: Interactive Editorial Ledger */}
          <div className="lg:col-span-6 bg-[var(--surface)] border border-[var(--border-strong)] divide-y divide-[var(--border-strong)]">
            {servicesData.map((service) => {
              const isSelected = service.id === activeId;
              return (
                <div key={service.id} className="group">
                  <button
                    type="button"
                    onClick={() => setActiveId(service.id)}
                    aria-expanded={isSelected}
                    data-testid={`service-row-${service.id}`}
                    className={`w-full text-left px-4 sm:px-6 py-5 sm:py-6 flex items-center justify-between gap-4 transition-colors ${
                      isSelected
                        ? 'bg-[#DCE2E8]/85 text-[var(--primary-text)]'
                        : 'bg-[var(--surface)] hover:bg-[#DCE2E8]/45 text-[var(--primary-text)]'
                    }`}
                  >
                    <div className="flex items-baseline gap-4 min-w-0">
                      <span
                        className={`font-mono text-xs sm:text-sm font-bold shrink-0 ${
                          isSelected ? 'text-[var(--accent)]' : 'text-[var(--muted)]'
                        }`}
                      >
                        {service.index}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-lg sm:text-2xl font-black tracking-[-0.02em] leading-tight truncate">
                          {service.title}
                        </h3>
                        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)] mt-1 truncate">
                          {service.discipline}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`w-8 h-8 rounded-sm border flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-[var(--accent)] border-[var(--accent-deep)] text-white'
                          : 'bg-[var(--bg)] border-[var(--border-strong)] text-[var(--primary-text)] group-hover:border-[var(--accent)]'
                      }`}
                      aria-hidden="true"
                    >
                      {isSelected ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    </span>
                  </button>

                  {/* Mobile inline expanded detail so small screens never scroll far */}
                  <AnimatePresence initial={false}>
                    {isSelected && (
                      <motion.div
                        initial={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                        transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                        className="overflow-hidden lg:hidden bg-[#DCE2E8]/40 border-t border-[var(--border)]"
                      >
                        <div className="px-4 py-4 space-y-4">
                          <p className="font-serif italic text-base text-[var(--primary-text)] leading-snug">
                            {service.headline}
                          </p>
                          <p className="text-sm text-[var(--secondary-text)] leading-relaxed">
                            {service.description}
                          </p>
                          <ServiceArchitectureBlueprint service={service} />
                          <ul className="space-y-1.5">
                            {service.deliverables.map((item) => (
                              <li key={item} className="flex items-start gap-2 text-xs text-[var(--secondary-text)]">
                                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                          <div className="flex flex-wrap gap-1.5">
                            {service.stack.map((tech) => (
                              <span
                                key={tech}
                                className="px-2 py-1 bg-[var(--surface)] border border-[var(--border-strong)] font-mono text-[10px] font-bold text-[var(--primary-text)] rounded-sm"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          {/* RIGHT 6 COLUMNS: Desktop Asymmetric Specification Sheet */}
          <div className="hidden lg:block lg:col-span-6 sticky top-24">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeService.id}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
                transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                className="relative bg-[var(--surface)] border border-[var(--border-strong)] p-6 xl:p-8 space-y-6 shadow-[0_18px_48px_rgba(9,11,14,0.06)]"
              >
                <ReticleCorners />

                <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
                  <div>
                    <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
                      SPECIFICATION {activeService.index} // {activeService.discipline}
                    </div>
                    <h3 className="text-3xl font-black tracking-[-0.03em] text-[var(--primary-text)] mt-1">
                      {activeService.title}
                    </h3>
                  </div>
                  <span className="font-serif italic text-3xl text-[var(--muted-dark)] leading-none select-none">
                    §{activeService.index}
                  </span>
                </div>

                <p className="font-serif italic text-xl leading-snug text-[var(--primary-text)]">
                  {activeService.headline}
                </p>

                <p className="text-sm xl:text-[15px] leading-relaxed text-[var(--secondary-text)]">
                  {activeService.description}
                </p>

                <ServiceArchitectureBlueprint service={activeService} />

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 pt-2">
                  <div className="xl:col-span-7 space-y-2.5">
                    <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--muted)]">
                      Scope &amp; Deliverables
                    </div>
                    <ul className="space-y-2">
                      {activeService.deliverables.map((item) => (
                        <li key={item} className="flex items-start gap-2 text-xs xl:text-sm text-[var(--secondary-text)]">
                          <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="xl:col-span-5 space-y-2.5">
                    <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--muted)]">
                      Verified Stack
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeService.stack.map((tech) => (
                        <span
                          key={tech}
                          className="px-2.5 py-1 bg-[var(--bg)] border border-[var(--border-strong)] font-mono text-[10px] font-bold text-[var(--primary-text)] rounded-sm"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {relatedProjects.length > 0 && (
                  <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)] font-semibold">
                      Related Case Studies
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {relatedProjects.map((proj) => (
                        <button
                          key={proj.id}
                          type="button"
                          onClick={() => onOpenProject(proj)}
                          className="px-3 py-1.5 bg-[var(--bg)] hover:bg-[var(--primary-text)] hover:text-[var(--surface)] border border-[var(--border-strong)] font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--primary-text)] rounded-sm inline-flex items-center gap-1 transition-colors"
                        >
                          <span>{proj.shortName}</span>
                          <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </RevealBlock>
      </div>
    </section>
  );
};
