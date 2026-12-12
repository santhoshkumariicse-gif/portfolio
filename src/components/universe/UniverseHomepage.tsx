import React, { Suspense, lazy, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Volume2, VolumeX, FastForward, Sparkles } from 'lucide-react';
import { AICore, useSanAI } from '../../ai';
import { SoundFX } from '../../utils/SoundFX';

const AIConversationPanel = lazy(() =>
  import('../../ai/AIConversationPanel').then((m) => ({ default: m.AIConversationPanel }))
);

interface CinematicPlanetProps {
  isWarping: boolean;
}

const CinematicPlanet: React.FC<CinematicPlanetProps> = ({ isWarping }) => {
  const planetGroupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const atmosphereRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (planetGroupRef.current) {
      planetGroupRef.current.rotation.y += delta * 0.12;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.06;
    }
    if (atmosphereRef.current) {
      atmosphereRef.current.rotation.y -= delta * 0.04;
    }

    // Camera orbital sway - framed to keep the planet elegantly in the upper half above the card
    if (!isWarping) {
      const t = state.clock.elapsedTime * 0.22;
      state.camera.position.x = Math.sin(t) * 4.5;
      state.camera.position.y = 16.5 + Math.cos(t * 0.7) * 0.8;
      state.camera.position.z = 47 + Math.cos(t) * 1.5;
      state.camera.lookAt(0, 14.5, 0);
    } else {
      // Rapid forward warp acceleration
      state.camera.position.z = THREE.MathUtils.damp(state.camera.position.z, -120, 2.5, delta);
      if ('fov' in state.camera) {
        const perspCam = state.camera as THREE.PerspectiveCamera;
        perspCam.fov = THREE.MathUtils.damp(perspCam.fov, 110, 3, delta);
        perspCam.updateProjectionMatrix();
      }
    }
  });

  return (
    <group position={[0, 0, 0]}>
      {/* 1. Ambient High-Key Technical Space Dust Particles */}
      <Stars
        radius={220}
        depth={60}
        count={1200}
        factor={3.0}
        saturation={0}
        fade
        speed={isWarping ? 7 : 0.8}
      />

      {/* 2. Central Cinematic Sculpture - Pure Deep Black Globe with Racing Red Accents, Elevated to Upper Half */}
      <group ref={planetGroupRef} position={[0, 19.5, 0]}>
        {/* Core Globe - Solid Deep Black */}
        <mesh>
          <sphereGeometry args={[7.8, 48, 48]} />
          <meshStandardMaterial
            color="#090B0E"
            roughness={0.4}
            metalness={0.6}
          />
        </mesh>

        {/* Precision Obsidian Continental Geometry Wireframe */}
        <mesh>
          <sphereGeometry args={[7.95, 32, 32]} />
          <meshStandardMaterial
            color="#171B20"
            emissive="#000000"
            wireframe
            transparent
            opacity={0.4}
          />
        </mesh>

        {/* Subtle Dark Rim Atmosphere Silhouette */}
        <mesh ref={atmosphereRef}>
          <sphereGeometry args={[8.35, 32, 32]} />
          <meshStandardMaterial
            color="#090B0E"
            emissive="#C62836"
            emissiveIntensity={0.15}
            transparent
            opacity={0.2}
            side={THREE.BackSide}
          />
        </mesh>

        {/* Precision Telemetry Orbital Ring - Black & Racing Red */}
        <mesh ref={ringRef} rotation={[Math.PI / 3.4, 0, 0]}>
          <ringGeometry args={[10.2, 13.2, 64]} />
          <meshStandardMaterial
            color="#090B0E"
            emissive="#C62836"
            emissiveIntensity={0.5}
            side={THREE.DoubleSide}
            transparent
            opacity={0.4}
            wireframe
          />
        </mesh>
      </group>

      {/* Sculpted Studio Telemetry Lighting */}
      <directionalLight position={[25, 35, 25]} intensity={1.1} color="#FFFFFF" />
      <pointLight position={[30, 20, 40]} color="#FFFFFF" intensity={0.9} distance={130} />
      <pointLight position={[-35, -20, -45]} color="#C62836" intensity={1.2} distance={140} />
      <ambientLight intensity={0.65} color="#DCE2E8" />
    </group>
  );
};

export interface UniverseHomepageProps {
  onViewJourney: () => void;
  onExplorePortfolio2D?: () => void;
}

export const UniverseHomepage: React.FC<UniverseHomepageProps> = ({
  onViewJourney
}) => {
  const [isWarping, setIsWarping] = useState(false);
  const [warpProgress, setWarpProgress] = useState(0);
  const warpIntervalRef = useRef<number | null>(null);
  const { announce, isMuted, toggleMute, isExpanded } = useSanAI();
  const [hasOpenedAI, setHasOpenedAI] = useState(false);

  React.useEffect(() => {
    if (isExpanded) {
      setHasOpenedAI(true);
    }
  }, [isExpanded]);

  React.useEffect(() => {
    return () => {
      if (warpIntervalRef.current !== null) {
        window.clearInterval(warpIntervalRef.current);
        warpIntervalRef.current = null;
      }
      if (typeof window !== 'undefined') {
        delete (window as any).__HOMEPAGE_RENDERER__;
        delete (window as any).__HOMEPAGE_SCENE__;
        delete (window as any).__HOMEPAGE_CAMERA__;
      }
    };
  }, []);

  // Handle VIEW JOURNEY click: starts warp transition, then hands over to Highway
  const handleViewJourney = () => {
    if (isWarping) return;
    setIsWarping(true);
    SoundFX.playWarp();
    announce("Welcome to The Road of Santhosh. Initiating interactive portfolio journey.");

    // Animate progress bar across 2.4s
    const startTime = Date.now();
    const duration = 2400;

    if (warpIntervalRef.current !== null) {
      window.clearInterval(warpIntervalRef.current);
    }

    warpIntervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setWarpProgress(pct);

      if (elapsed >= duration) {
        if (warpIntervalRef.current !== null) {
          window.clearInterval(warpIntervalRef.current);
          warpIntervalRef.current = null;
        }
        onViewJourney();
      }
    }, 40);
  };

  const handleSkipTransition = () => {
    if (warpIntervalRef.current !== null) {
      window.clearInterval(warpIntervalRef.current);
      warpIntervalRef.current = null;
    }
    SoundFX.playClick();
    onViewJourney();
  };

  return (
    <div className="relative w-full h-screen bg-[#DCE2E8] overflow-hidden select-none font-mono">
      {/* 1. Main 3D WebGL Canvas */}
      <div className="absolute inset-0 z-0">
        <Canvas
          camera={{ position: [0, 12, 48], fov: 50, near: 0.1, far: 600 }}
          dpr={[1, 1.5]}
          onCreated={({ gl, scene, camera }) => {
            if (typeof window !== 'undefined') {
              (window as any).__HOMEPAGE_RENDERER__ = gl;
              (window as any).__HOMEPAGE_SCENE__ = scene;
              (window as any).__HOMEPAGE_CAMERA__ = camera;
            }
          }}
          gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        >
          <color attach="background" args={['#DCE2E8']} />
          <fog attach="fog" args={['#DCE2E8', 40, 260]} />
          <CinematicPlanet isWarping={isWarping} />
        </Canvas>
      </div>

      {/* 2. Vignette and Ambient Radial Overlay */}
      <div className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(201,208,216,0.65)_100%)]" />

      {/* 2b. Subtle Ambient Telemetry Orbital Ring */}
      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center opacity-25">
        <svg
          viewBox="0 0 800 800"
          className="w-[85vw] max-w-[700px] h-auto animate-[spin_120s_linear_infinite]"
        >
          <circle cx="400" cy="400" r="380" fill="none" stroke="#87919D" strokeWidth="0.8" strokeDasharray="6 12" opacity="0.4" />
          <circle cx="400" cy="400" r="300" fill="none" stroke="#090B0E" strokeWidth="1" strokeDasharray="24 16" opacity="0.3" />
          <circle cx="400" cy="400" r="220" fill="none" stroke="#C62836" strokeWidth="1" opacity="0.35" />
        </svg>
      </div>

      {/* 3. Top Clean Light Automotive Header Bar (Opaque) */}
      <header className="pointer-events-auto absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-4 sm:px-8 py-3 sm:py-4 border-b border-[rgba(9,11,14,0.14)] bg-[#F2F4F7] shadow-sm">
        <div className="flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-[#C62836] shadow-[0_0_8px_#C62836]" aria-hidden="true" />
          <span className="text-[11px] sm:text-xs font-mono font-black tracking-widest text-[#090B0E] uppercase">
            SANTHOSH KUMAR M <span className="text-[#4E5763] hidden sm:inline font-normal">· 2026 PORTFOLIO</span>
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Audio Mute Button */}
          <button
            type="button"
            onClick={toggleMute}
            aria-pressed={!isMuted}
            className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border text-xs transition-colors active:scale-[0.96] shadow-sm ${
              !isMuted
                ? 'bg-[#C62836] border-[#9B1C28] text-white hover:bg-[#A61F2B]'
                : 'bg-[#DCE2E8] border-[rgba(9,11,14,0.16)] text-[#090B0E] hover:bg-[#C9D0D8] hover:border-[#C62836]'
            }`}
            title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
            aria-label={isMuted ? 'Unmute Sound' : 'Mute Sound'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* 4. Center Presentation Hero */}
      {!isWarping && (
        <main className="pointer-events-auto absolute inset-0 z-20 flex flex-col items-center justify-end pb-3 sm:pb-8 p-3 sm:p-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="relative max-w-xl w-full flex flex-col items-center space-y-2 sm:space-y-3 px-4 py-3.5 sm:px-8 sm:py-5 rounded-2xl bg-[#F2F4F7] border border-[rgba(9,11,14,0.16)] shadow-[0_12px_36px_rgba(9,11,14,0.14)] overflow-hidden"
            style={{ backgroundColor: '#F2F4F7' }}
          >
            {/* Top Racing Red Accent Bar */}
            <div className="absolute top-0 left-0 right-0 h-[3px] bg-[#C62836]" />

            {/* Technical Status Pill */}
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 rounded-full bg-[#DCE2E8] border border-[rgba(9,11,14,0.14)] text-[#090B0E] text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-wider">
              <Sparkles className="w-3 h-3 text-[#C62836]" aria-hidden="true" />
              <span>INTERACTIVE 3D PRESENTATION</span>
            </div>

            {/* Developer Identity Heading - 100% READABLE BOLD OBSIDIAN */}
            <h1 className="text-xl sm:text-3xl md:text-[38px] font-black tracking-tight text-[#090B0E] uppercase font-sans leading-tight select-text text-center sm:whitespace-nowrap">
              SANTHOSH KUMAR M
            </h1>

            {/* Subheading / Profession from Resume - CRISP BOLD OBSIDIAN */}
            <div className="text-[10px] sm:text-xs font-mono text-[#090B0E] font-bold tracking-wide sm:tracking-widest uppercase text-center leading-relaxed max-w-sm sm:max-w-none">
              CYBERSECURITY ENTHUSIAST · COMPUTER SCIENCE ENGINEER
            </div>

            {/* Clear, Non-Redundant Recruiter Narrative - HIGH CONTRAST */}
            <p className="text-xs sm:text-sm text-[#171B20] font-sans max-w-md leading-relaxed font-medium">
              B.E. Computer Science student at Gnanamani College of Technology (GPA: 7.2, Exp. 2027). Specializing in web application security, vulnerability assessment, and Python automation.
            </p>

            {/* Primary Action CTA: VIEW JOURNEY */}
            <div className="flex items-center justify-center pt-1 w-full max-w-xs">
              <button
                type="button"
                onClick={handleViewJourney}
                className="w-full min-h-[44px] px-6 sm:px-8 py-2.5 sm:py-3 bg-[#C62836] hover:bg-[#A61F2B] active:scale-[0.96] text-white rounded-xl font-bold text-xs sm:text-sm uppercase tracking-widest shadow-[0_4px_18px_rgba(198,40,54,0.32)] transition-all flex items-center justify-center gap-2 border border-[#9B1C28]"
                title="Launch the 3D Highway Experience"
              >
                <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current text-white" aria-hidden="true" />
                <span>VIEW JOURNEY</span>
              </button>
            </div>
          </motion.div>
        </main>
      )}

      {/* 5. CINEMATIC TRANSITION SEQUENCE (Solid Ice Grey, Zero Glassmorphism) */}
      <AnimatePresence>
        {isWarping && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-auto absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#DCE2E8] p-6 text-center select-none"
          >
            {/* Warp Telemetry & Title Display */}
            <div className="relative max-w-xl w-full flex flex-col items-center space-y-6">
              {/* Status Telemetry */}
              <div className="flex items-center gap-2 text-[#C62836] text-xs font-black tracking-widest uppercase">
                <span className="w-2 h-2 rounded-full bg-[#C62836] animate-pulse" aria-hidden="true" />
                <span>SAN AI // ENGAGING HIGHWAY TELEMETRY</span>
              </div>

              {/* Grand Reveal Title */}
              <motion.div
                initial={{ scale: 0.94, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.45 }}
                className="space-y-2"
              >
                <h2 className="text-3xl sm:text-5xl font-black text-[#090B0E] tracking-widest uppercase font-sans">
                  THE ROAD OF SANTHOSH
                </h2>
                <div className="text-xs sm:text-sm text-[#090B0E] font-mono tracking-widest font-bold">
                  POWERED BY SAN AI // INITIALIZING KM 0
                </div>
              </motion.div>

              {/* Sequential Road Luminaire Activation Progress Bar */}
              <div className="w-full max-w-md bg-[#C9D0D8] h-2.5 rounded-full overflow-hidden border border-[rgba(9,11,14,0.16)]">
                <div
                  className="h-full bg-[#C62836] transition-all duration-75"
                  style={{ width: `${warpProgress}%` }}
                />
              </div>

              <div className="text-[11px] text-[#171B20] tracking-wider font-mono font-bold tabular-nums">
                SEQUENTIAL LUMINAIRE IGNITION: {warpProgress}%
              </div>

              {/* Skip Transition Button */}
              <button
                type="button"
                onClick={handleSkipTransition}
                className="mt-4 min-h-[44px] px-5 py-2 bg-[#F2F4F7] hover:bg-[#C9D0D8] active:scale-[0.96] text-[#090B0E] rounded-lg text-xs font-bold uppercase tracking-wider border border-[rgba(9,11,14,0.18)] hover:border-[#C62836] transition-colors flex items-center gap-2 shadow-sm"
              >
                <span>Skip Transition</span>
                <FastForward className="w-3.5 h-3.5 text-[#C62836]" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 6. Floating SAN AI Core in Top Right */}
      <div className="fixed top-[72px] right-3 sm:top-20 sm:right-8 z-30 pointer-events-auto">
        <AICore size={72} />
      </div>

      {/* 7. SAN AI Interactive Dialogue Panel (loaded on demand when expanded) */}
      {hasOpenedAI && (
        <Suspense fallback={null}>
          <AIConversationPanel />
        </Suspense>
      )}
    </div>
  );
};
