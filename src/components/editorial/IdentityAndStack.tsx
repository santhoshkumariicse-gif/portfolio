import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Award, Briefcase, GraduationCap, Shield } from 'lucide-react';
import { skillsData } from '../../data/skills';
import { experienceData } from '../../data/experience';
import { educationData } from '../../data/education';
import { certificationsData } from '../../data/certifications';
import { achievementsData } from '../../data/achievements';
import { processData } from '../../data/process';
import { ProjectCaseStudy } from '../../data/projectCaseStudies';
import { EDITORIAL_EASE, RevealBlock, SectionIndexHeader } from './MotionPrimitives';

export interface IdentityAndStackProps {
  projects: ProjectCaseStudy[];
  onOpenProject: (project: ProjectCaseStudy) => void;
}

export const IdentityAndStack: React.FC<IdentityAndStackProps> = ({
  projects,
  onOpenProject
}) => {
  const [activeCategoryId, setActiveCategoryId] = useState<string>(skillsData[0].id);
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);
  const reduced = useReducedMotion();

  const activeCategory = skillsData.find((c) => c.id === activeCategoryId) || skillsData[0];

  // Match projects referencing the selected skill token (honest substring match)
  const matchingProjects = selectedSkill
    ? projects.filter((p) => {
        const needle = selectedSkill.toLowerCase().split(' ')[0].replace(/[^a-z0-9]/g, '');
        if (needle.length < 2) return false;
        const hay = `${p.technologies.join(' ')} ${p.category} ${p.solution}`.toLowerCase();
        return hay.includes(needle);
      })
    : [];

  return (
    <section
      id="identity"
      aria-labelledby="identity-heading"
      className="py-16 sm:py-24 overflow-x-clip border-b border-[var(--border-strong)]"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-16 sm:space-y-24">
        {/* PART A: Interactive Technology Stack */}
        <div>
          <SectionIndexHeader
            number="03"
            label="TECHNOLOGY STACK // INTERACTIVE MATRIX"
            title={
              <span id="identity-heading">
                Stack, <span className="font-serif italic font-normal text-[var(--accent)]">Process</span> &amp; Experience
              </span>
            }
            description="Select any engineering domain and click individual tools to inspect where they connect across verified case studies."
          />

          <RevealBlock className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Domain Selector Column */}
            <div
              role="tablist"
              aria-label="Technology domains"
              className="lg:col-span-4 bg-[var(--surface)] border border-[var(--border-strong)] divide-y divide-[var(--border)] flex flex-col"
            >
              {skillsData.map((cat) => {
                const isSelected = cat.id === activeCategoryId;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      setActiveCategoryId(cat.id);
                      setSelectedSkill(null);
                    }}
                    className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                      isSelected
                        ? 'bg-[var(--primary-text)] text-[var(--surface)]'
                        : 'bg-[var(--surface)] text-[var(--primary-text)] hover:bg-[var(--bg)]'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span
                        className={`font-mono text-[10px] font-bold shrink-0 ${
                          isSelected ? 'text-[var(--accent-signal)]' : 'text-[var(--accent)]'
                        }`}
                      >
                        {cat.number}
                      </span>
                      <span className="text-xs sm:text-[13px] font-bold truncate">{cat.title}</span>
                    </span>
                    <span
                      className={`font-mono text-[10px] shrink-0 ${
                        isSelected ? 'text-[#C9D0D8]' : 'text-[var(--muted)]'
                      }`}
                    >
                      {cat.items.length}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Domain Interactive Details */}
            <div className="lg:col-span-8 bg-[var(--surface)] border border-[var(--border-strong)] p-5 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[var(--border)] pb-4">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent)] font-bold">
                      DOMAIN {activeCategory.number} // {activeCategory.items.length} CAPABILITIES
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--primary-text)] mt-1">
                      {activeCategory.title}
                    </h3>
                  </div>
                </div>

                <p className="text-sm sm:text-[15px] text-[var(--secondary-text)] leading-relaxed max-w-2xl">
                  {activeCategory.description}
                </p>

                {/* Interactive Skill Tokens */}
                <div className="flex flex-wrap gap-2.5 pt-2">
                  {activeCategory.items.map((item) => {
                    const isPicked = selectedSkill === item;
                    return (
                      <motion.button
                        key={item}
                        type="button"
                        whileTap={reduced ? undefined : { scale: 0.96 }}
                        onClick={() => setSelectedSkill(isPicked ? null : item)}
                        aria-pressed={isPicked}
                        className={`px-3.5 py-2.5 rounded-sm font-mono text-xs font-bold border transition-colors ${
                          isPicked
                            ? 'bg-[var(--accent)] border-[var(--accent-deep)] text-white'
                            : 'bg-[var(--bg)] border-[var(--border-strong)] text-[var(--primary-text)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
                        }`}
                      >
                        {item}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Cross-link Readout */}
              <div className="pt-4 border-t border-[var(--border)] min-h-[56px] flex flex-wrap items-center justify-between gap-3">
                {selectedSkill ? (
                  <>
                    <div className="font-mono text-[11px] text-[var(--secondary-text)]">
                      Selected: <strong className="text-[var(--primary-text)]">{selectedSkill}</strong>
                      {matchingProjects.length === 0 && (
                        <span className="text-[var(--muted)]"> · Core capability applied across coursework &amp; labs.</span>
                      )}
                    </div>
                    {matchingProjects.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {matchingProjects.map((proj) => (
                          <button
                            key={proj.id}
                            type="button"
                            onClick={() => onOpenProject(proj)}
                            className="px-2.5 py-1.5 bg-[var(--primary-text)] hover:bg-[var(--accent)] text-[var(--surface)] font-mono text-[10px] font-bold uppercase rounded-sm inline-flex items-center gap-1 transition-colors"
                          >
                            <span>{proj.shortName}</span>
                            <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                    Tip: Click any technology chip above to highlight linked case studies.
                  </span>
                )}
              </div>
            </div>
          </RevealBlock>
        </div>

        {/* PART B: 5-Step Engineering Process Rail */}
        <RevealBlock className="space-y-6">
          <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.18em]">
            <span className="font-bold text-[var(--accent)]">[03.1]</span>
            <span className="h-[1px] w-8 bg-[var(--border-strong)]" aria-hidden="true" />
            <span className="text-[var(--primary-text)] font-bold">How I Build</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-px bg-[var(--border-strong)] border border-[var(--border-strong)]">
            {processData.map((step, i) => (
              <motion.div
                key={step.number}
                initial={reduced ? undefined : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: i * 0.06, ease: EDITORIAL_EASE }}
                className="bg-[var(--surface)] p-5 flex flex-col justify-between gap-4 hover:bg-[#DCE2E8]/60 transition-colors"
              >
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="font-bold text-[var(--accent)]">{step.number}</span>
                  <span className="w-4 h-[1px] bg-[var(--border-strong)]" aria-hidden="true" />
                </div>
                <div className="space-y-2">
                  <h4 className="font-sans text-base font-black text-[var(--primary-text)] leading-snug">
                    {step.title}
                  </h4>
                  <p className="text-xs leading-relaxed text-[var(--secondary-text)]">
                    {step.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </RevealBlock>

        {/* PART C: Asymmetric Experience Timeline & Credentials */}
        <RevealBlock className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Experience Column (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.18em]">
              <Briefcase className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
              <span className="text-[var(--primary-text)] font-bold">Experience &amp; Academic Timeline</span>
            </div>

            <div className="bg-[var(--surface)] border border-[var(--border-strong)] divide-y divide-[var(--border-strong)]">
              {experienceData.map((exp) => (
                <article key={`${exp.role}-${exp.organization}`} className="p-5 sm:p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em]">
                    <span className="font-bold text-[var(--accent)]">{exp.period}</span>
                    <span className="text-[var(--muted)]">{exp.location}</span>
                  </div>
                  <div>
                    <h4 className="text-lg sm:text-xl font-black text-[var(--primary-text)] leading-snug">
                      {exp.role}
                    </h4>
                    <div className="font-serif italic text-base text-[var(--secondary-text)]">
                      {exp.organization}
                    </div>
                  </div>
                  <p className="text-sm text-[var(--secondary-text)] leading-relaxed">
                    {exp.description}
                  </p>
                  <ul className="space-y-1.5 pt-1">
                    {exp.highlights.map((hl) => (
                      <li key={hl} className="flex items-start gap-2 text-xs text-[var(--secondary-text)]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] mt-1.5 shrink-0" aria-hidden="true" />
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>

          {/* Education + Certs + Achievements Column (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Education Dossier */}
            <div className="bg-[var(--primary-text)] text-[var(--surface)] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-signal)] font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4" aria-hidden="true" />
                  <span>Education</span>
                </span>
                <span>{educationData.period}</span>
              </div>
              <div>
                <h4 className="text-xl font-black leading-snug">{educationData.institution}</h4>
                <p className="font-serif italic text-base text-[#DCE2E8] mt-0.5">
                  {educationData.degree} — {educationData.department}
                </p>
              </div>
              <div className="flex flex-wrap gap-3 pt-2 border-t border-white/15 font-mono text-xs">
                <span>GPA: <strong className="text-white">{educationData.gpa}</strong></span>
                <span className="text-[#87919D]">·</span>
                <span>Expected: <strong className="text-white">{educationData.expectedGraduation}</strong></span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {educationData.coursework.map((cw) => (
                  <span
                    key={cw}
                    className="px-2 py-1 bg-[#171B20] border border-white/15 font-mono text-[10px] text-[#DCE2E8] rounded-sm"
                  >
                    {cw}
                  </span>
                ))}
              </div>
            </div>

            {/* Certifications */}
            <div className="bg-[var(--surface)] border border-[var(--border-strong)] p-5 space-y-4">
              <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--primary-text)] pb-2.5 border-b border-[var(--border)]">
                <Shield className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                <span>Certifications &amp; Practical Labs</span>
              </div>
              <div className="space-y-3.5">
                {certificationsData.map((cert) => (
                  <div key={cert.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                      <span className="text-[var(--accent)] font-bold uppercase">{cert.category}</span>
                      <span className="text-[var(--muted)]">{cert.date}</span>
                    </div>
                    <h5 className="text-sm font-bold text-[var(--primary-text)] leading-snug">{cert.title}</h5>
                    <div className="text-xs text-[var(--muted)] font-medium">{cert.issuer}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Achievements */}
            <div className="bg-[var(--surface)] border border-[var(--border-strong)] p-5 space-y-4">
              <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--primary-text)] pb-2.5 border-b border-[var(--border)]">
                <Award className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                <span>Highlights &amp; Club Activity</span>
              </div>
              <div className="space-y-3.5">
                {achievementsData.map((ach) => (
                  <div key={ach.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                      <span className="text-[var(--accent)] font-bold uppercase">{ach.category}</span>
                      <span className="text-[var(--muted)]">{ach.date}</span>
                    </div>
                    <h5 className="text-sm font-bold text-[var(--primary-text)] leading-snug">{ach.title}</h5>
                    <p className="text-xs text-[var(--secondary-text)] leading-relaxed">{ach.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </RevealBlock>
      </div>
    </section>
  );
};
