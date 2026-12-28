import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export const EDITORIAL_EASE = [0.16, 1, 0.3, 1] as const;

interface RevealBlockProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

export const RevealBlock: React.FC<RevealBlockProps> = ({
  children,
  className = '',
  delay = 0,
  y = 20
}) => {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.55, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface SectionIndexHeaderProps {
  number: string;
  label: string;
  title: React.ReactNode;
  description?: string;
  rightSlot?: React.ReactNode;
}

export const SectionIndexHeader: React.FC<SectionIndexHeaderProps> = ({
  number,
  label,
  title,
  description,
  rightSlot
}) => {
  return (
    <div className="border-t border-[var(--border-strong)] pt-6 sm:pt-8 mb-10 sm:mb-14">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.18em]">
          <span className="font-bold text-[var(--accent)]">[{number}]</span>
          <span className="h-[1px] w-8 bg-[var(--border-strong)]" aria-hidden="true" />
          <span className="text-[var(--secondary-text)] font-semibold">{label}</span>
        </div>
        {rightSlot}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-end">
        <div className="lg:col-span-8">
          <h2 className="text-[clamp(2rem,4.8vw,4.1rem)] font-black tracking-[-0.035em] leading-[0.98] text-[var(--primary-text)] font-sans">
            {title}
          </h2>
        </div>
        {description && (
          <div className="lg:col-span-4">
            <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--secondary-text)] max-w-md lg:ml-auto">
              {description}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export const ReticleCorners: React.FC<{ colorClass?: string }> = ({
  colorClass = 'border-[var(--accent)]'
}) => (
  <>
    <span aria-hidden="true" className={`pointer-events-none absolute top-0 left-0 w-2.5 h-2.5 border-t-2 border-l-2 ${colorClass}`} />
    <span aria-hidden="true" className={`pointer-events-none absolute top-0 right-0 w-2.5 h-2.5 border-t-2 border-r-2 ${colorClass}`} />
    <span aria-hidden="true" className={`pointer-events-none absolute bottom-0 left-0 w-2.5 h-2.5 border-b-2 border-l-2 ${colorClass}`} />
    <span aria-hidden="true" className={`pointer-events-none absolute bottom-0 right-0 w-2.5 h-2.5 border-b-2 border-r-2 ${colorClass}`} />
  </>
);
