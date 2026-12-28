import React, { useState } from 'react';
import {
  Mail,
  Phone,
  MapPin,
  Copy,
  Check,
  ExternalLink,
  Compass,
  ArrowUpRight
} from 'lucide-react';
import { personalProfileData } from '../../data/profile';
import { ReticleCorners, RevealBlock } from './MotionPrimitives';

export interface EditorialContactProps {
  onLaunchHighway: () => void;
}

export const EditorialContact: React.FC<EditorialContactProps> = ({ onLaunchHighway }) => {
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(personalProfileData.contact.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      // Fallback safely if clipboard API unavailable
      window.location.href = `mailto:${personalProfileData.contact.email}`;
    }
  };

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="pt-16 sm:pt-24 pb-10 overflow-x-clip bg-[var(--bg)]"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <RevealBlock className="border-t border-[var(--border-strong)] pt-8 sm:pt-10">
          <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.18em] mb-6">
            <span className="font-bold text-[var(--accent)]">[04]</span>
            <span className="h-[1px] w-8 bg-[var(--border-strong)]" aria-hidden="true" />
            <span className="text-[var(--secondary-text)] font-semibold">DIRECT DISPATCH // CONNECT</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Left Expressive CTA Block */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-8">
              <div className="space-y-4">
                <h2
                  id="contact-heading"
                  className="text-[clamp(2.25rem,5.5vw,4.75rem)] font-black tracking-[-0.04em] leading-[0.95] text-[var(--primary-text)]"
                >
                  Let&apos;s build something{' '}
                  <span className="font-serif italic font-normal text-[var(--accent)]">secure</span> &amp; enduring.
                </h2>
                <p className="text-sm sm:text-base text-[var(--secondary-text)] leading-relaxed max-w-xl">
                  Available for entry-level cybersecurity roles, SOC analyst trainee positions,
                  Python automation work, and web/software engineering internships.
                </p>
              </div>

              {/* Primary Email Bar with Copy Action */}
              <div className="bg-[var(--surface)] border border-[var(--border-strong)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)] font-bold">
                    Direct Email
                  </div>
                  <a
                    href={`mailto:${personalProfileData.contact.email}`}
                    className="font-mono text-sm sm:text-lg font-bold text-[var(--primary-text)] hover:text-[var(--accent)] transition-colors break-all"
                  >
                    {personalProfileData.contact.email}
                  </a>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="h-10 px-3.5 rounded-sm bg-[var(--bg)] border border-[var(--border-strong)] hover:border-[var(--accent)] text-[var(--primary-text)] font-mono text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
                    aria-label="Copy email address"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                  <a
                    href={`mailto:${personalProfileData.contact.email}`}
                    className="h-10 px-4 rounded-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-mono text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Email</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Right Channels & 3D Highway Card */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-4">
              <div className="relative bg-[var(--surface)] border border-[var(--border-strong)] p-5 sm:p-6 divide-y divide-[var(--border)]">
                <ReticleCorners />

                <div className="pb-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-[var(--accent)] shrink-0" aria-hidden="true" />
                    <div>
                      <div className="font-mono text-[9px] uppercase tracking-wider text-[var(--muted)]">Phone</div>
                      <a
                        href={`tel:${personalProfileData.contact.phone.replace(/\s+/g, '')}`}
                        className="font-mono text-xs sm:text-sm font-bold text-[var(--primary-text)] hover:text-[var(--accent)] transition-colors"
                      >
                        {personalProfileData.contact.phone}
                      </a>
                    </div>
                  </div>
                </div>

                <div className="py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <MapPin className="w-4 h-4 text-[var(--accent)] shrink-0" aria-hidden="true" />
                    <div>
                      <div className="font-mono text-[9px] uppercase tracking-wider text-[var(--muted)]">Location</div>
                      <div className="font-mono text-xs sm:text-sm font-bold text-[var(--primary-text)]">
                        {personalProfileData.contact.location} · {personalProfileData.contact.timezone}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 grid grid-cols-2 gap-2.5">
                  <a
                    href={personalProfileData.contact.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-10 px-3 rounded-sm bg-[var(--primary-text)] hover:bg-[var(--accent)] text-[var(--surface)] font-mono text-[10px] font-bold uppercase tracking-wider inline-flex items-center justify-between gap-1 transition-colors"
                  >
                    <span>GitHub</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>
                  <a
                    href={personalProfileData.contact.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-10 px-3 rounded-sm bg-[var(--bg)] border border-[var(--border-strong)] hover:border-[var(--accent)] hover:text-[var(--accent)] text-[var(--primary-text)] font-mono text-[10px] font-bold uppercase tracking-wider inline-flex items-center justify-between gap-1 transition-colors"
                  >
                    <span>LinkedIn</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {/* Preserved 3D Highway Experience Portal Card */}
              <button
                type="button"
                onClick={onLaunchHighway}
                className="w-full text-left bg-[var(--primary-text)] hover:bg-[var(--secondary-text)] text-[var(--surface)] border border-[var(--primary-text)] p-5 flex items-center justify-between gap-4 transition-colors group"
              >
                <div className="space-y-1">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-signal)] font-bold flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Interactive 3D Edition</span>
                  </div>
                  <div className="font-sans text-lg font-black leading-snug">
                    Enter The Road of Santhosh
                  </div>
                  <div className="font-mono text-[10px] text-[#C9D0D8]">
                    7-chapter spline highway WebGL experience preserved intact
                  </div>
                </div>
                <ArrowUpRight className="w-5 h-5 text-[var(--accent-signal)] shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" aria-hidden="true" />
              </button>
            </div>
          </div>
        </RevealBlock>

        {/* Minimal Editorial Footer */}
        <footer className="mt-14 pt-6 pb-16 sm:pb-12 pr-14 sm:pr-16 border-t border-[var(--border)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
          <div>
            © 2026 <strong className="text-[var(--primary-text)]">{personalProfileData.name}</strong> · Built with React, TypeScript &amp; Framer Motion
          </div>
          <div className="flex items-center gap-4">
            <span>Palette: Ice Grey · Obsidian · Racing Red</span>
            <a
              href="#overview"
              className="text-[var(--primary-text)] hover:text-[var(--accent)] font-bold transition-colors"
            >
              Top ↑
            </a>
          </div>
        </footer>
      </div>
    </section>
  );
};
