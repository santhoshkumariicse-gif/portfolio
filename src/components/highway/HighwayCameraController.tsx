import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useHighwayState } from './HighwayStateContext';
import { HIGHWAY_SPLINE, getPointAtProgress, getTangentAtProgress } from './HighwaySpline';

export const HighwayCameraController: React.FC = () => {
  const { camera } = useThree();
  const { progress, stepFrame, isTransitioning, currentSectionIndex } = useHighwayState();

  const camTargetPos = useRef(new THREE.Vector3(0, 4, 16));
  const lookTarget = useRef(new THREE.Vector3(0, 2, -20));
  const openingStartRef = useRef<number | null>(null);

  useFrame((state, delta) => {
    // 1. Step progress animation towards target section
    stepFrame(delta);

    if (openingStartRef.current === null) {
      const isSkip =
        typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('skipIntro') === 'true';
      openingStartRef.current = isSkip ? -10 : state.clock.elapsedTime;
    }
    const openingElapsed = state.clock.elapsedTime - openingStartRef.current;
    const openingAmount = THREE.MathUtils.smoothstep(openingElapsed, 0.25, 2.8);
    const openingProgress = THREE.MathUtils.lerp(0, progress, openingAmount);

    // 2. Active position along spline
    const activeProgress = openingElapsed < 2.8 ? openingProgress : progress;
    const pt = getPointAtProgress(activeProgress);
    const tangent = getTangentAtProgress(activeProgress);
    const up = new THREE.Vector3(0, 1, 0);

    const isMobile = state.size.width < 768;

    // 3. Billboard Rig Computation for Active Chapter Stop
    // Section index: 0 (KM 1.0) to 6 (KM 7.0)
    const k = currentSectionIndex; // 0 to 6
    const secProgress = (k + 1) / 7.0;
    const secPt = HIGHWAY_SPLINE.getPointAt(secProgress);
    const secTangent = HIGHWAY_SPLINE.getTangentAt(secProgress).normalize();
    const secRight = new THREE.Vector3().crossVectors(secTangent, up).normalize();

    const isCenter = k === 6;
    const isLeft = k % 2 === 0 && !isCenter; // 0: left, 1: right, 2: left, 3: right, 4: left, 5: right, 6: center
    const lateral = isCenter ? 0.0 : (isLeft ? -13.0 : 13.0);
    const billboardHeight = isCenter ? 15.8 : 8.5;
    const inwardAngle = isCenter ? 0.0 : (isLeft ? 0.26 : -0.26); // ~15 deg inward

    const baseAngle = Math.atan2(secTangent.x, secTangent.z) + Math.PI;
    const rotY = baseAngle + inwardAngle;
    const billboardNormal = new THREE.Vector3(Math.sin(rotY), 0, Math.cos(rotY)).normalize();

    // Actual 3D Billboard Center
    const billboardCenter = secPt.clone().addScaledVector(secRight, lateral);
    billboardCenter.y += billboardHeight;

    // Viewing Rig Positions
    const viewDist = isMobile ? 35.0 : 16.5;
    const lateralShift = isCenter ? 0.0 : (isLeft ? 1.4 : -1.4);

    const stationCamPos = billboardCenter
      .clone()
      .addScaledVector(billboardNormal, viewDist)
      .addScaledVector(secRight, isMobile ? 0.0 : lateralShift);

    const stationLookPos = billboardCenter.clone();

    // 4. In-Transit Traveling Camera Rig along Spline
    const travelCamPos = pt
      .clone()
      .addScaledVector(tangent, isMobile ? -22.0 : -18.0)
      .add(new THREE.Vector3(0, isMobile ? 4.8 : 4.2, 0));

    const travelLookPos = pt
      .clone()
      .addScaledVector(tangent, 28.0)
      .add(new THREE.Vector3(0, isMobile ? 3.2 : 2.5, 0));

    // Blend between travel camera and stationary viewing rig
    const distToStop = Math.abs(activeProgress - secProgress);
    // Smooth blend window when approaching within 0.035 of milestone
    const blendFactor = isTransitioning
      ? 1.0 - THREE.MathUtils.smoothstep(distToStop, 0.002, 0.035)
      : 1.0;

    const targetCam = travelCamPos.clone().lerp(stationCamPos, blendFactor);
    const targetLook = travelLookPos.clone().lerp(stationLookPos, blendFactor);

    // Subtle gentle float when stationary
    if (blendFactor > 0.8) {
      const floatY = Math.sin(state.clock.elapsedTime * 1.5) * 0.03;
      targetCam.y += floatY;
    }

    // 5. Dynamic Camera FOV
    if ('fov' in camera) {
      const baseFOV = isMobile ? 65.0 : 50.0;
      const targetFOV = isTransitioning ? baseFOV + 6.0 : baseFOV;
      const perspCam = camera as THREE.PerspectiveCamera;
      perspCam.fov = THREE.MathUtils.damp(perspCam.fov, targetFOV, 3.5, delta);
      perspCam.updateProjectionMatrix();
    }

    // 6. Smooth Camera Damping
    const lerpFactor = 1.0 - Math.exp(-8.0 * delta);
    camTargetPos.current.lerp(targetCam, lerpFactor);
    lookTarget.current.lerp(targetLook, lerpFactor);

    camera.position.copy(camTargetPos.current);
    camera.lookAt(lookTarget.current);
  });

  return null;
};
