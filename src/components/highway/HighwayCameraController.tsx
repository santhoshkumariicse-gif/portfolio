import React, { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useHighwayState } from './HighwayStateContext';
import { HIGHWAY_SPLINE, getPointAtProgress, getTangentAtProgress } from './HighwaySpline';

const UP_VEC = new THREE.Vector3(0, 1, 0);

export const HighwayCameraController: React.FC = () => {
  const { camera, gl, size } = useThree();
  const {
    getLiveProgress,
    stepFrame,
    isTransitioning,
    isJourneyPaused,
    currentSectionIndex,
    experienceMode,
    inspectedSectionIndex,
    markPointerDrag
  } = useHighwayState();

  const camTargetPos = useRef(new THREE.Vector3(0, 4, 16));
  const lookTarget = useRef(new THREE.Vector3(0, 2, -20));
  const initializedRef = useRef(false);

  // Paused-aware timers so Pause freezes both opening intro and idle float
  const openingElapsedRef = useRef<number>(
    typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('skipIntro') === 'true'
      ? 10
      : 0
  );
  const idlePhaseRef = useRef<number>(0);

  // Interactive mode bounded inspection offsets
  const targetYawRef = useRef(0);
  const targetPitchRef = useRef(0);
  const targetZoomRef = useRef(0);
  const currentYawRef = useRef(0);
  const currentPitchRef = useRef(0);
  const currentZoomRef = useRef(0);

  const dragStateRef = useRef<{ active: boolean; pointerId: number; lastX: number; lastY: number; movedDist: number }>({
    active: false,
    pointerId: -1,
    lastX: 0,
    lastY: 0,
    movedDist: 0
  });

  // Reusable scratch math objects (zero per-frame heap allocations)
  const scratch = useRef({
    pt: new THREE.Vector3(),
    tangent: new THREE.Vector3(),
    right: new THREE.Vector3(),
    secPt: new THREE.Vector3(),
    secTangent: new THREE.Vector3(),
    secRight: new THREE.Vector3(),
    billboardNormal: new THREE.Vector3(),
    billboardCenter: new THREE.Vector3(),
    stationCamPos: new THREE.Vector3(),
    stationLookPos: new THREE.Vector3(),
    travelCamPos: new THREE.Vector3(),
    travelLookPos: new THREE.Vector3(),
    targetCam: new THREE.Vector3(),
    targetLook: new THREE.Vector3(),
    orbitOffset: new THREE.Vector3(),
    euler: new THREE.Euler(0, 0, 0, 'YXZ')
  });

  // Reset inspection offsets when switching chapters or returning to Cinematic mode
  useEffect(() => {
    targetYawRef.current = 0;
    targetPitchRef.current = 0;
    targetZoomRef.current = 0;
  }, [currentSectionIndex, experienceMode]);

  // Bounded pointer/touch drag & wheel inspection in Interactive mode
  useEffect(() => {
    const dom = gl.domElement;
    if (!dom) return;

    if (experienceMode !== 'interactive' || inspectedSectionIndex !== null) {
      dom.style.touchAction = 'pan-y';
      dragStateRef.current.active = false;
      return;
    }

    dom.style.touchAction = 'none';

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragStateRef.current = {
        active: true,
        pointerId: e.pointerId,
        lastX: e.clientX,
        lastY: e.clientY,
        movedDist: 0
      };
      try {
        dom.setPointerCapture(e.pointerId);
      } catch {
        // Safe fallback
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      if (!ds.active || ds.pointerId !== e.pointerId) return;
      const dx = e.clientX - ds.lastX;
      const dy = e.clientY - ds.lastY;
      ds.lastX = e.clientX;
      ds.lastY = e.clientY;
      ds.movedDist += Math.hypot(dx, dy);
      if (ds.movedDist > 6) {
        markPointerDrag();
      }

      targetYawRef.current = THREE.MathUtils.clamp(targetYawRef.current - dx * 0.0032, -0.38, 0.38);
      targetPitchRef.current = THREE.MathUtils.clamp(targetPitchRef.current - dy * 0.0024, -0.24, 0.24);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (dragStateRef.current.pointerId === e.pointerId) {
        if (dragStateRef.current.movedDist > 6) {
          markPointerDrag();
        }
        dragStateRef.current.active = false;
        dragStateRef.current.pointerId = -1;
        try {
          if (dom.hasPointerCapture(e.pointerId)) dom.releasePointerCapture(e.pointerId);
        } catch {
          // Safe fallback
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetZoomRef.current = THREE.MathUtils.clamp(
        targetZoomRef.current + e.deltaY * 0.005,
        -3.0,
        4.5
      );
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      dom.style.touchAction = 'pan-y';
      dragStateRef.current.active = false;
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
    };
  }, [gl, experienceMode, inspectedSectionIndex, markPointerDrag]);

  // Update mobile/desktop FOV cleanly even if resized while paused
  useEffect(() => {
    if (!isJourneyPaused || !('fov' in camera)) return;
    const isMobile = size.width < 768;
    const perspCam = camera as THREE.PerspectiveCamera;
    const baseFOV = isMobile ? 65.0 : 50.0;
    if (Math.abs(perspCam.fov - baseFOV) > 0.5) {
      perspCam.fov = baseFOV;
      perspCam.updateProjectionMatrix();
    }
  }, [size.width, isJourneyPaused, camera]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);

    // Pause freezes progress, opening glide, camera position, look direction, and FOV
    if (isJourneyPaused) {
      return;
    }

    // 1. Step progress animation towards target section
    stepFrame(dt);
    const liveProgress = getLiveProgress();

    if (openingElapsedRef.current < 2.8) {
      openingElapsedRef.current += dt;
    }
    idlePhaseRef.current += dt;

    const openingElapsed = openingElapsedRef.current;
    const openingAmount = THREE.MathUtils.smoothstep(openingElapsed, 0.25, 2.8);
    const activeProgress = openingElapsed < 2.8
      ? THREE.MathUtils.lerp(0, liveProgress, openingAmount)
      : liveProgress;

    const s = scratch.current;
    s.pt.copy(getPointAtProgress(activeProgress));
    s.tangent.copy(getTangentAtProgress(activeProgress));
    s.right.crossVectors(s.tangent, UP_VEC).normalize();

    const isMobile = state.size.width < 768;

    // 2. Billboard Rig Computation for Active Chapter Stop (0..6 => KM 1..7)
    const k = currentSectionIndex;
    const secProgress = (k + 1) / 7.0;
    HIGHWAY_SPLINE.getPointAt(secProgress, s.secPt);
    HIGHWAY_SPLINE.getTangentAt(secProgress, s.secTangent).normalize();
    s.secRight.crossVectors(s.secTangent, UP_VEC).normalize();

    const isCenter = k === 6;
    const isLeft = k % 2 === 0 && !isCenter;
    const lateral = isCenter ? 0.0 : (isLeft ? -13.0 : 13.0);
    const billboardHeight = isCenter ? 15.8 : 8.5;
    const inwardAngle = isCenter ? 0.0 : (isLeft ? 0.26 : -0.26);

    const baseAngle = Math.atan2(s.secTangent.x, s.secTangent.z) + Math.PI;
    const rotY = baseAngle + inwardAngle;
    s.billboardNormal.set(Math.sin(rotY), 0, Math.cos(rotY)).normalize();

    // Actual 3D Billboard Center
    s.billboardCenter.copy(s.secPt).addScaledVector(s.secRight, lateral);
    s.billboardCenter.y += billboardHeight;

    // Station Viewing Rig
    const viewDist = isMobile ? 35.0 : 16.5;
    const lateralShift = isCenter ? 0.0 : (isLeft ? 1.4 : -1.4);

    s.stationCamPos
      .copy(s.billboardCenter)
      .addScaledVector(s.billboardNormal, viewDist)
      .addScaledVector(s.secRight, isMobile ? 0.0 : lateralShift);

    s.stationLookPos.copy(s.billboardCenter);

    // Apply bounded Interactive inspection orbit around billboardCenter
    currentYawRef.current = THREE.MathUtils.damp(currentYawRef.current, targetYawRef.current, 7.0, dt);
    currentPitchRef.current = THREE.MathUtils.damp(currentPitchRef.current, targetPitchRef.current, 7.0, dt);
    currentZoomRef.current = THREE.MathUtils.damp(currentZoomRef.current, targetZoomRef.current, 7.0, dt);

    if (
      Math.abs(currentYawRef.current) > 0.0002 ||
      Math.abs(currentPitchRef.current) > 0.0002 ||
      Math.abs(currentZoomRef.current) > 0.001
    ) {
      s.orbitOffset.copy(s.stationCamPos).sub(s.billboardCenter);
      const baseDist = s.orbitOffset.length();
      const clampedDist = Math.max(12.0, baseDist + currentZoomRef.current);
      s.orbitOffset.multiplyScalar(clampedDist / Math.max(baseDist, 0.001));
      s.euler.set(currentPitchRef.current, currentYawRef.current, 0, 'YXZ');
      s.orbitOffset.applyEuler(s.euler);
      s.stationCamPos.copy(s.billboardCenter).add(s.orbitOffset);
      // Keep camera safely above road level
      s.stationCamPos.y = Math.max(s.secPt.y + 2.5, s.stationCamPos.y);
    }

    // 3. In-Transit Traveling Camera Rig along Spline
    s.travelCamPos
      .copy(s.pt)
      .addScaledVector(s.tangent, isMobile ? -22.0 : -18.0);
    s.travelCamPos.y += isMobile ? 4.8 : 4.2;

    s.travelLookPos
      .copy(s.pt)
      .addScaledVector(s.tangent, 28.0);
    s.travelLookPos.y += isMobile ? 3.2 : 2.5;

    // Blend smoothly between travel rig and stationary viewing rig
    const distToStop = Math.abs(activeProgress - secProgress);
    const blendFactor = isTransitioning
      ? 1.0 - THREE.MathUtils.smoothstep(distToStop, 0.002, 0.05)
      : 1.0;

    s.targetCam.copy(s.travelCamPos).lerp(s.stationCamPos, blendFactor);
    s.targetLook.copy(s.travelLookPos).lerp(s.stationLookPos, blendFactor);

    // Subtle breathing float when stationary in Cinematic mode
    if (blendFactor > 0.8 && experienceMode === 'cinematic') {
      s.targetCam.y += Math.sin(idlePhaseRef.current * 1.5) * 0.03;
    }

    // 4. Dynamic Camera FOV
    if ('fov' in camera) {
      const baseFOV = isMobile ? 65.0 : 50.0;
      const targetFOV = isTransitioning ? baseFOV + 6.0 : baseFOV;
      const perspCam = camera as THREE.PerspectiveCamera;
      perspCam.fov = THREE.MathUtils.damp(perspCam.fov, targetFOV, 4.5, dt);
      perspCam.updateProjectionMatrix();
    }

    // 5. Smooth Camera Damping
    if (!initializedRef.current) {
      camTargetPos.current.copy(s.targetCam);
      lookTarget.current.copy(s.targetLook);
      initializedRef.current = true;
    } else {
      const lerpFactor = 1.0 - Math.exp(-8.0 * dt);
      camTargetPos.current.lerp(s.targetCam, lerpFactor);
      lookTarget.current.lerp(s.targetLook, lerpFactor);
    }

    camera.position.copy(camTargetPos.current);
    camera.lookAt(lookTarget.current);
  });

  return null;
};
