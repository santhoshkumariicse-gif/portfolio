import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { DETAILED_HIGHWAY_MILESTONES, HighwayMilestoneData } from './HighwayMilestones';
import { HIGHWAY_SPLINE } from './HighwaySpline';
import { useHighwayState } from './HighwayStateContext';
import { SoundFX } from '../../utils/SoundFX';
import {
  getAdaptiveResolution,
  createAdaptiveBillboardTexture
} from './billboardTextureRenderer';

interface SingleBillboardProps {
  data: HighwayMilestoneData;
  billboardIndex: number;
  onSelect: (data: HighwayMilestoneData) => void;
}

const SingleBillboard: React.FC<SingleBillboardProps> = ({ data, billboardIndex, onSelect }) => {
  const meshRef = useRef<THREE.Group>(null);
  const accentTrimRef = useRef<THREE.Mesh>(null);
  const scaleTargetRef = useRef(new THREE.Vector3(1, 1, 1));
  const textureRef = useRef<THREE.CanvasTexture | null>(null);
  const displayMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const [hovered, setHovered] = useState(false);
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);
  const { camera, gl, size } = useThree();
  const { currentSection, currentSectionIndex } = useHighwayState();

  const isActive = Math.abs(currentSection.km - data.km) < 0.45;
  const isInActiveWindow = Math.abs(currentSectionIndex - billboardIndex) <= 1;

  // Quantize viewport bucket so minor resize jitter doesn't churn textures
  const resolution = useMemo(
    () => getAdaptiveResolution(size.width, isInActiveWindow),
    [size.width >= 1440 ? 'desktop' : size.width >= 768 ? 'laptop' : 'mobile', isInActiveWindow]
  );

  // Lazy adaptive-resolution CanvasTexture generation & strict disposal
  useEffect(() => {
    let isMounted = true;
    const maxAnisotropy = gl.capabilities.getMaxAnisotropy();

    createAdaptiveBillboardTexture(data, resolution, maxAnisotropy).then((nextTexture) => {
      if (!nextTexture) return;
      if (!isMounted) {
        nextTexture.dispose();
        return;
      }
      if (textureRef.current && textureRef.current !== nextTexture) {
        textureRef.current.dispose();
      }
      textureRef.current = nextTexture;
      setTexture(nextTexture);

      if (typeof window !== 'undefined') {
        const reg = ((window as any).__BILLBOARD_TEXTURES__ ||= {});
        reg[data.id] = {
          width: resolution.width,
          height: resolution.height,
          tier: resolution.tier
        };
      }
    });

    return () => {
      isMounted = false;
    };
  }, [data, resolution.width, resolution.height, resolution.tier, gl]);

  // Ensure Three.js material binds & recompiles cleanly whenever texture changes or upgrades
  useEffect(() => {
    if (displayMatRef.current && texture) {
      displayMatRef.current.map = texture;
      displayMatRef.current.emissiveMap = texture;
      displayMatRef.current.needsUpdate = true;
    }
  }, [texture]);

  // Final cleanup on component unmount
  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
      if (textureRef.current) {
        textureRef.current.dispose();
        textureRef.current = null;
      }
      if (typeof window !== 'undefined' && (window as any).__BILLBOARD_TEXTURES__) {
        delete (window as any).__BILLBOARD_TEXTURES__[data.id];
      }
    };
  }, [data.id]);

  // Compute 3D Position and Orientation along the Spline (preserving exact camera framing)
  const { position, rotationY, width, height } = useMemo(() => {
    const t = data.progress;
    const pt = HIGHWAY_SPLINE.getPointAt(t);
    const tangent = HIGHWAY_SPLINE.getTangentAt(t).normalize();
    const upVector = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(tangent, upVector).normalize();

    const w = 18.0;
    const h = 10.125; // Exact 16:9 widescreen mapping to 3840x2160 UHD canvas
    const isCenter = data.side === 'overhead' || data.km >= 6.8;
    const lateral = isCenter ? 0.0 : (data.lateralOffset ?? (data.side === 'left' ? -13.0 : 13.0));
    const yPos = isCenter ? 15.8 : 8.5;

    const finalPos = pt.clone().addScaledVector(right, lateral);
    finalPos.y += yPos;

    const baseAngle = Math.atan2(tangent.x, tangent.z) + Math.PI;
    const inwardAngle = isCenter ? 0.0 : (lateral < 0 ? 0.26 : -0.26); // ~15 deg inward
    const rotY = baseAngle + inwardAngle;

    return {
      position: [finalPos.x, finalPos.y, finalPos.z] as [number, number, number],
      rotationY: rotY,
      width: w,
      height: h
    };
  }, [data]);

  useFrame((_state, delta) => {
    if (!meshRef.current) return;
    const dist = camera.position.distanceTo(meshRef.current.position);
    const isNearby = dist < 75;

    if (accentTrimRef.current) {
      const trimMat = accentTrimRef.current.material as THREE.MeshBasicMaterial;
      if (trimMat) {
        const targetOpacity = isActive || hovered ? 0.85 : isNearby ? 0.45 : 0.22;
        trimMat.opacity = THREE.MathUtils.damp(trimMat.opacity, targetOpacity, 6, delta);
      }
    }

    const targetScale = hovered ? 1.02 : isActive ? 1.01 : 1.0;
    scaleTargetRef.current.set(targetScale, targetScale, targetScale);
    meshRef.current.scale.lerp(scaleTargetRef.current, delta * 8);
  });

  const handleClick = (e: any) => {
    e.stopPropagation();
    SoundFX.playClick();
    onSelect(data);
  };

  const handlePointerOver = (e: any) => {
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
    setHovered(true);
    SoundFX.playHover();
  };

  const handlePointerOut = () => {
    document.body.style.cursor = 'auto';
    setHovered(false);
  };

  const isKM1Personal = data.id === 'km-1';
  const isDarkFrame = data.category === 'profile' || data.category === 'cybersecurity';
  const frameColor = isDarkFrame ? '#14181F' : '#DCE2E8';
  const frameMetalness = isDarkFrame ? 0.85 : 0.32;
  const frameRoughness = isDarkFrame ? 0.26 : 0.42;

  return (
    <group
      ref={meshRef}
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      {/* 1. Structural Truss Backing Frame */}
      <mesh position={[0, 0, -0.44]}>
        <boxGeometry args={[width + 0.85, height + 0.85, 0.52]} />
        <meshStandardMaterial
          color={frameColor}
          metalness={frameMetalness}
          roughness={frameRoughness}
        />
      </mesh>

      {/* 2. Precision Racing Red Anodized Edge Trim (Restrained, Zero Excessive Bloom) */}
      <mesh ref={accentTrimRef} position={[0, 0, -0.14]}>
        <planeGeometry args={[width + 0.52, height + 0.52]} />
        <meshBasicMaterial
          color="#E10620"
          transparent
          opacity={0.45}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 3. Matte Obsidian Inner Recessed Bezel */}
      <mesh position={[0, 0, -0.05]}>
        <planeGeometry args={[width + 0.28, height + 0.28]} />
        <meshStandardMaterial
          color="#0D1015"
          roughness={0.55}
          metalness={0.6}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 4. High-Resolution 4K UHD Display Surface (Exact 16:9, Satin Anti-Glare Finish) */}
      <mesh position={[0, 0, 0.02]}>
        <planeGeometry args={[width, height]} />
        {texture ? (
          <meshStandardMaterial
            key="textured"
            ref={displayMatRef}
            map={texture}
            color="#B8BEC6"
            emissive="#FFFFFF"
            emissiveMap={texture}
            emissiveIntensity={0.42}
            roughness={0.62}
            metalness={0.04}
            side={THREE.DoubleSide}
          />
        ) : (
          <meshStandardMaterial
            key="placeholder"
            color={frameColor}
            roughness={0.6}
            metalness={0.3}
            side={THREE.DoubleSide}
          />
        )}
      </mesh>

      {/* Subtle Dedicated Portrait Fill Light for KM 1 */}
      {isKM1Personal && (
        <group position={[0, height / 2 + 1.5, 3]}>
          <pointLight color="#F4FBF7" intensity={1.8} distance={24} />
        </group>
      )}

      {/* 5. Top Machined Gantry Trim Bar */}
      <group position={[0, height / 2 + 0.56, 0.08]}>
        <mesh>
          <boxGeometry args={[width + 0.2, 0.64, 0.26]} />
          <meshStandardMaterial color={frameColor} metalness={frameMetalness} roughness={frameRoughness} />
        </mesh>
        <mesh position={[0, 0, 0.16]}>
          <planeGeometry args={[width * 0.96, 0.09]} />
          <meshBasicMaterial color={data.accentColor} />
        </mesh>
      </group>

      {/* 6. Bottom Status Plate Trim Bar */}
      <group position={[0, -height / 2 - 0.56, 0.08]}>
        <mesh>
          <boxGeometry args={[width + 0.2, 0.64, 0.26]} />
          <meshStandardMaterial color={frameColor} metalness={frameMetalness} roughness={frameRoughness} />
        </mesh>
        <mesh position={[0, 0, 0.16]}>
          <planeGeometry args={[width * 0.96, 0.09]} />
          <meshBasicMaterial color={data.accentColor} />
        </mesh>
      </group>

      {/* 7. Ground Support Pylons (side billboards) */}
      {data.side !== 'overhead' && (
        <group position={[0, -height / 2 - 3.5, -0.44]}>
          <mesh position={[-width * 0.35, 0, 0]}>
            <cylinderGeometry args={[0.25, 0.35, 7.0, 12]} />
            <meshStandardMaterial color="#1B2027" metalness={0.82} roughness={0.28} />
          </mesh>
          <mesh position={[width * 0.35, 0, 0]}>
            <cylinderGeometry args={[0.25, 0.35, 7.0, 12]} />
            <meshStandardMaterial color="#1B2027" metalness={0.82} roughness={0.28} />
          </mesh>
        </group>
      )}

      {/* 8. Overhead Arch Support Columns (KM 7 Destination Gantry) */}
      {data.side === 'overhead' && (
        <group position={[0, -height / 2 - 6.0, -0.44]}>
          <mesh position={[-width / 2 - 1.5, 0, 0]}>
            <cylinderGeometry args={[0.45, 0.6, 16.0, 12]} />
            <meshStandardMaterial color="#1B2027" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[width / 2 + 1.5, 0, 0]}>
            <cylinderGeometry args={[0.45, 0.6, 16.0, 12]} />
            <meshStandardMaterial color="#1B2027" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>
      )}
    </group>
  );
};

export interface HighwayBillboardsMeshProps {
  onSelectMilestone: (data: HighwayMilestoneData) => void;
}

export const HighwayBillboardsMesh: React.FC<HighwayBillboardsMeshProps> = ({ onSelectMilestone }) => {
  const billboards = useMemo(
    () => DETAILED_HIGHWAY_MILESTONES.filter((m) => m.id !== 'km-0'),
    []
  );

  return (
    <group name="HighwayMilestoneBillboards">
      {billboards.map((milestone, idx) => (
        <SingleBillboard
          key={milestone.id}
          data={milestone}
          billboardIndex={idx}
          onSelect={onSelectMilestone}
        />
      ))}
    </group>
  );
};
