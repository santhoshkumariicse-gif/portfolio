import React, { useState, lazy, Suspense } from 'react';

// Primary Creative Developer Experience & Preserved 3D Experiences
const CreativePortfolio = lazy(() =>
  import('./components/editorial/CreativePortfolio').then((m) => ({ default: m.CreativePortfolio }))
);
const UniverseHomepage = lazy(() =>
  import('./components/universe/UniverseHomepage').then((m) => ({ default: m.UniverseHomepage }))
);
const HighwayStage = lazy(() =>
  import('./components/highway/HighwayStage').then((m) => ({ default: m.HighwayStage }))
);

const FallbackLoader: React.FC = () => (
  <div className="fixed inset-0 bg-[#DCE2E8] flex items-center justify-center font-mono text-xs text-[#626C78]">
    <div className="flex flex-col items-center gap-3.5">
      <div className="w-8 h-8 rounded-full border-2 border-[#C62836] border-t-transparent animate-spin shadow-[0_0_15px_rgba(198,40,54,0.3)]" />
      <span className="text-[#090B0E] tracking-widest uppercase font-bold text-[11px]">
        INITIALIZING PORTFOLIO EXPERIENCE
      </span>
    </div>
  </div>
);

type PortfolioMode = 'editorial' | 'universe' | 'highway';

const getInitialMode = (): PortfolioMode => {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const spaPath = params.get('p') || '';
    if (params.get('mode') === 'highway' || window.location.hash === '#highway' || spaPath.includes('highway')) {
      return 'highway';
    }
    if (params.get('mode') === 'universe') {
      return 'universe';
    }
  }
  return 'editorial';
};

export const App: React.FC = () => {
  const [portfolioMode, setPortfolioMode] = useState<PortfolioMode>(getInitialMode);

  const handleEnterHighway = () => {
    setPortfolioMode('highway');
    if (typeof window !== 'undefined' && window.history.pushState) {
      const url = new URL(window.location.href);
      url.searchParams.set('mode', 'highway');
      window.history.pushState({}, '', url.toString());
    }
  };

  const handleReturnHome = () => {
    setPortfolioMode('editorial');
    if (typeof window !== 'undefined' && window.history.pushState) {
      const url = new URL(window.location.href);
      url.searchParams.delete('mode');
      window.history.pushState({}, '', url.toString());
    }
  };

  if (portfolioMode === 'highway') {
    return (
      <Suspense fallback={<FallbackLoader />}>
        <HighwayStage onReturnToUniverse={handleReturnHome} />
      </Suspense>
    );
  }

  if (portfolioMode === 'universe') {
    return (
      <Suspense fallback={<FallbackLoader />}>
        <UniverseHomepage onViewJourney={handleEnterHighway} />
      </Suspense>
    );
  }

  return (
    <Suspense fallback={<FallbackLoader />}>
      <CreativePortfolio onViewJourney={handleEnterHighway} />
    </Suspense>
  );
};

export default App;
