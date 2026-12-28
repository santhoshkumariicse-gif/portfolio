import React, { useState, useEffect, Suspense, lazy } from 'react';
import { useReducedMotion } from 'framer-motion';
import { AICore, useSanAI } from '../../ai';
import { SoundFX } from '../../utils/SoundFX';
import { projectCaseStudies, ProjectCaseStudy } from '../../data/projectCaseStudies';
import { EditorialNav } from './EditorialNav';
import { EditorialHero } from './EditorialHero';
import { EllipticalProjectOrbit } from './EllipticalProjectOrbit';
import { ServicesEditorial } from './ServicesEditorial';
import { IdentityAndStack } from './IdentityAndStack';
import { EditorialContact } from './EditorialContact';
import { ProjectCaseStudyModal } from './ProjectCaseStudyModal';

const AIConversationPanel = lazy(() =>
  import('../../ai/AIConversationPanel').then((m) => ({ default: m.AIConversationPanel }))
);

export interface CreativePortfolioProps {
  onViewJourney: () => void;
}

const SECTION_IDS = ['overview', 'orbit', 'services', 'identity', 'contact'];

export const CreativePortfolio: React.FC<CreativePortfolioProps> = ({ onViewJourney }) => {
  const [selectedProject, setSelectedProject] = useState<ProjectCaseStudy | null>(null);
  const [activeSection, setActiveSection] = useState<string>('overview');
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [hasOpenedAI, setHasOpenedAI] = useState<boolean>(false);
  const [isMobile, setIsMobile] = useState<boolean>(
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  const { isMuted, toggleMute, isExpanded, lastAction, clearLastAction, announce } = useSanAI();
  const reduced = useReducedMotion();

  useEffect(() => {
    if (isExpanded) setHasOpenedAI(true);
  }, [isExpanded]);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Scroll spy & reading progress hairline
  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(docHeight > 0 ? scrollTop / docHeight : 0);

      let current = SECTION_IDS[0];
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 0.38) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // React to SAN AI navigation commands cleanly on the editorial page
  useEffect(() => {
    if (!lastAction) return;
    if (lastAction.type === 'navigate_zone') {
      const map: Record<string, string> = {
        'origin-coast': 'overview',
        'skill-forest': 'identity',
        'project-city': 'orbit',
        'experience-mountain': 'identity',
        'contact-beacon': 'contact'
      };
      const targetId = map[lastAction.target];
      if (targetId) {
        document.getElementById(targetId)?.scrollIntoView({
          behavior: reduced ? 'auto' : 'smooth',
          block: 'start'
        });
      }
      clearLastAction();
    } else if (lastAction.type === 'open_modal') {
      const found = projectCaseStudies.find((p) =>
        p.id.includes(lastAction.target) || p.title.toLowerCase().includes(lastAction.target.toLowerCase())
      );
      if (found) setSelectedProject(found);
      clearLastAction();
    }
  }, [lastAction, clearLastAction, reduced]);

  const handleLaunchHighway = () => {
    SoundFX.playWarp();
    announce('Launching The Road of Santhosh interactive 3D highway journey.');
    onViewJourney();
  };

  const handleExploreOrbit = () => {
    SoundFX.playClick();
    document.getElementById('orbit')?.scrollIntoView({
      behavior: reduced ? 'auto' : 'smooth',
      block: 'start'
    });
  };

  return (
    <div className="min-h-screen w-full bg-[var(--bg)] text-[var(--primary-text)] selection:bg-[var(--accent)] selection:text-white overflow-x-clip">
      {/* Skip Navigation Link for Keyboard / Screen Reader Accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:bg-[var(--primary-text)] focus:text-[var(--surface)] focus:font-mono focus:text-xs focus:font-bold focus:rounded-sm"
      >
        Skip to main content
      </a>

      <EditorialNav
        activeSection={activeSection}
        isMuted={isMuted}
        onToggleMute={toggleMute}
        onLaunchHighway={handleLaunchHighway}
        scrollProgress={scrollProgress}
      />

      <main id="main-content">
        <EditorialHero
          onExploreOrbit={handleExploreOrbit}
          onLaunchHighway={handleLaunchHighway}
        />

        <EllipticalProjectOrbit
          projects={projectCaseStudies}
          onSelectProject={(proj) => {
            SoundFX.playClick();
            setSelectedProject(proj);
          }}
        />

        <ServicesEditorial
          projects={projectCaseStudies}
          onOpenProject={(proj) => {
            SoundFX.playClick();
            setSelectedProject(proj);
          }}
        />

        <IdentityAndStack
          projects={projectCaseStudies}
          onOpenProject={(proj) => {
            SoundFX.playClick();
            setSelectedProject(proj);
          }}
        />

        <EditorialContact onLaunchHighway={handleLaunchHighway} />
      </main>

      {/* Full Technical Case Study Modal */}
      {selectedProject && (
        <ProjectCaseStudyModal
          project={selectedProject}
          allProjects={projectCaseStudies}
          onClose={() => setSelectedProject(null)}
          onSelectProject={(proj) => setSelectedProject(proj)}
        />
      )}

      {/* Preserved Floating SAN AI Copilot */}
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-30 pointer-events-auto print-hide">
        <AICore size={isMobile ? 48 : 56} compact />
      </div>

      {hasOpenedAI && (
        <Suspense fallback={null}>
          <AIConversationPanel />
        </Suspense>
      )}
    </div>
  );
};
