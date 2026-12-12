import React, { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { HIGHWAY_SPLINE } from './HighwaySpline';
import { useHighwayState } from './HighwayStateContext';

const baseUrl = import.meta.env.BASE_URL || '/';

// Preload all 10 GLBs for instant highway initialization
useGLTF.preload(`${baseUrl}assets/3d/signature_hybrid_tree.glb`);
useGLTF.preload(`${baseUrl}assets/3d/roadside_shrub_cluster.glb`);
useGLTF.preload(`${baseUrl}assets/3d/charcoal_landscape_rock.glb`);
useGLTF.preload(`${baseUrl}assets/3d/cool_white_red_edge_streetlight.glb`);
useGLTF.preload(`${baseUrl}assets/3d/ice_grey_guardrail_segment.glb`);
useGLTF.preload(`${baseUrl}assets/3d/ice_grey_illuminated_planter.glb`);
useGLTF.preload(`${baseUrl}assets/3d/chapter_transition_tunnel.glb`);
useGLTF.preload(`${baseUrl}assets/3d/holographic_milestone_marker.glb`);
useGLTF.preload(`${baseUrl}assets/3d/final_contact_pavilion.glb`);
useGLTF.preload(`${baseUrl}assets/3d/milestone_billboard_rig.glb`);

// Reusable Instanced Mesh Renderer for multi-mesh GLTF scenes
interface InstancedGLBProps {
  scene: THREE.Group;
  matrices: THREE.Matrix4[];
  name?: string;
  activeRatio?: number;
  onMaterialsReady?: (materials: THREE.Material[]) => void;
}

const InstancedGLB: React.FC<InstancedGLBProps> = ({ scene, matrices, name, activeRatio }) => {
  const count = matrices.length;

  const meshParts = useMemo(() => {
    const parts: { geometry: THREE.BufferGeometry; material: THREE.Material }[] = [];
    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        parts.push({
          geometry: mesh.geometry,
          material: mesh.material as THREE.Material
        });
      }
    });
    return parts;
  }, [scene]);

  const instancedMeshes = useMemo(() => {
    return meshParts.map((part) => {
      const im = new THREE.InstancedMesh(part.geometry, part.material, count);
      for (let i = 0; i < count; i++) {
        im.setMatrixAt(i, matrices[i]);
      }
      im.instanceMatrix.needsUpdate = true;
      return im;
    });
  }, [meshParts, matrices, count]);

  useEffect(() => {
    const activeCount = activeRatio !== undefined ? Math.max(1, Math.min(count, Math.ceil(count * activeRatio))) : count;
    instancedMeshes.forEach((im) => {
      im.count = activeCount;
    });
  }, [instancedMeshes, count, activeRatio]);

  useEffect(() => {
    return () => {
      // Dispose only InstancedMesh wrappers owned by this component; shared GLTF geometries/materials remain cached
      instancedMeshes.forEach((im) => im.dispose());
    };
  }, [instancedMeshes]);

  return (
    <group name={name}>
      {instancedMeshes.map((im, idx) => (
        <primitive key={idx} object={im} />
      ))}
    </group>
  );
};

export const HighwayEnvironmentAssets: React.FC = () => {
  const { isJourneyPaused } = useHighwayState();
  const { size } = useThree();
  const isMobileViewport = size.width < 768;
  // Load models
  const treeGLB = useGLTF(`${baseUrl}assets/3d/signature_hybrid_tree.glb`);
  const shrubGLB = useGLTF(`${baseUrl}assets/3d/roadside_shrub_cluster.glb`);
  const rockGLB = useGLTF(`${baseUrl}assets/3d/charcoal_landscape_rock.glb`);
  const streetlightGLB = useGLTF(`${baseUrl}assets/3d/cool_white_red_edge_streetlight.glb`);
  const guardrailGLB = useGLTF(`${baseUrl}assets/3d/ice_grey_guardrail_segment.glb`);
  const planterGLB = useGLTF(`${baseUrl}assets/3d/ice_grey_illuminated_planter.glb`);
  const tunnelGLB = useGLTF(`${baseUrl}assets/3d/chapter_transition_tunnel.glb`);
  const markerGLB = useGLTF(`${baseUrl}assets/3d/holographic_milestone_marker.glb`);
  const pavilionGLB = useGLTF(`${baseUrl}assets/3d/final_contact_pavilion.glb`);

  // Animation refs
  const treesGroupRef = useRef<THREE.Group>(null);
  const hologramRefs = useRef<(THREE.Group | null)[]>([]);
  const windPhaseRef = useRef(0);

  // Base CAD rotation to map Blender Z-up to Three.js Y-up
  const qCAD = useMemo(
    () => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2),
    []
  );

  // Sightline clearance helper so tall trees/streetlights/signs never occlude billboard viewing cones (desktop & mobile)
  const isSightlineClear = (t: number, side: number) => {
    for (let km = 1; km <= 7; km++) {
      const tKm = km / 7.0;
      if (km === 7) {
        if (t >= 0.945) return false;
        continue;
      }
      const bSide = km % 2 === 1 ? -1 : 1;
      if (side === bSide && t >= tKm - 0.042 && t <= tKm + 0.016) {
        return false;
      }
    }
    return true;
  };

  // Helper computing terrain height along sculpted embankment shoulder
  const getShoulderGroundY = (roadY: number, absLateral: number): number => {
    if (absLateral <= 19.0) return roadY - 0.06;
    const slopeFactor = THREE.MathUtils.clamp((absLateral - 19.0) / 18.0, 0, 1);
    return THREE.MathUtils.lerp(roadY - 0.06, -0.4, slopeFactor);
  };

  // Sculpted Continuous Roadside Embankment & Turf Verge (eliminates floating trees/rocks along elevated incline)
  const { embankmentGeo, turfGeo } = useMemo(() => {
    const SEGMENTS = 110;
    const up = new THREE.Vector3(0, 1, 0);
    const eVerts: number[] = [];
    const eIndices: number[] = [];
    const tVerts: number[] = [];
    const tIndices: number[] = [];

    let eBase = 0;
    let tBase = 0;
    for (const side of [-1, 1]) {
      for (let i = 0; i <= SEGMENTS; i++) {
        const t = i / SEGMENTS;
        const pt = HIGHWAY_SPLINE.getPointAt(t);
        const tangent = HIGHWAY_SPLINE.getTangentAt(t).normalize();
        const right = new THREE.Vector3().crossVectors(tangent, up).normalize();

        // Gravel/slate embankment from road shoulder (±7.55) to outer terrain floor (±37)
        const innerPt = pt.clone().addScaledVector(right, side * 7.55);
        innerPt.y = pt.y - 0.08;
        const crestPt = pt.clone().addScaledVector(right, side * 19.0);
        crestPt.y = pt.y - 0.08;
        const toePt = pt.clone().addScaledVector(right, side * 37.0);
        toePt.y = -0.42;

        eVerts.push(innerPt.x, innerPt.y, innerPt.z, crestPt.x, crestPt.y, crestPt.z, toePt.x, toePt.y, toePt.z);

        // Deep natural green turf verge strip inset slightly above embankment crest (±9.2 to ±23.5)
        const turfIn = pt.clone().addScaledVector(right, side * 9.2);
        turfIn.y = pt.y - 0.04;
        const turfOut = pt.clone().addScaledVector(right, side * 23.5);
        turfOut.y = getShoulderGroundY(pt.y, 23.5) + 0.01;
        tVerts.push(turfIn.x, turfIn.y, turfIn.z, turfOut.x, turfOut.y, turfOut.z);

        if (i < SEGMENTS) {
          const row0 = eBase + i * 3;
          const row1 = eBase + (i + 1) * 3;
          if (side === 1) {
            eIndices.push(row0, row1, row0 + 1, row0 + 1, row1, row1 + 1);
            eIndices.push(row0 + 1, row1 + 1, row0 + 2, row0 + 2, row1 + 1, row1 + 2);
          } else {
            eIndices.push(row0, row0 + 1, row1, row0 + 1, row1 + 1, row1);
            eIndices.push(row0 + 1, row0 + 2, row1 + 1, row0 + 2, row1 + 2, row1 + 1);
          }

          const tr0 = tBase + i * 2;
          const tr1 = tBase + (i + 1) * 2;
          if (side === 1) {
            tIndices.push(tr0, tr1, tr0 + 1, tr0 + 1, tr1, tr1 + 1);
          } else {
            tIndices.push(tr0, tr0 + 1, tr1, tr0 + 1, tr1 + 1, tr1);
          }
        }
      }
      eBase += (SEGMENTS + 1) * 3;
      tBase += (SEGMENTS + 1) * 2;
    }

    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute('position', new THREE.Float32BufferAttribute(eVerts, 3));
    eGeo.setIndex(eIndices);
    eGeo.computeVertexNormals();

    const tGeo = new THREE.BufferGeometry();
    tGeo.setAttribute('position', new THREE.Float32BufferAttribute(tVerts, 3));
    tGeo.setIndex(tIndices);
    tGeo.computeVertexNormals();

    return { embankmentGeo: eGeo, turfGeo: tGeo };
  }, []);

  useEffect(() => {
    return () => {
      embankmentGeo.dispose();
      turfGeo.dispose();
    };
  }, [embankmentGeo, turfGeo]);

  // 1. Generate Tree Matrices along highway (organic multi-height canopy variation, strictly sightline-safe)
  const treeMatrices = useMemo(() => {
    const matrices: THREE.Matrix4[] = [];
    const TREE_COUNT = 46;
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i < TREE_COUNT; i++) {
      const t = 0.03 + (((i * 0.61803398875) % 1) * 0.93);
      const side = i % 2 === 0 ? -1 : 1;
      if (!isSightlineClear(t, side)) continue;
      const pt = HIGHWAY_SPLINE.getPointAt(t);
      const tangent = HIGHWAY_SPLINE.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, up).normalize();

      const pseudoRand = Math.sin(i * 12.9898 + 78.233);
      const heightRand = Math.abs(Math.cos(i * 7.13 + 1.9));
      const absLat = 13.8 + Math.abs(pseudoRand) * 12.5;
      const lateralDist = side * absLat;
      const forwardJitter = pseudoRand * 6.5;

      const pos = pt.clone().addScaledVector(right, lateralDist).addScaledVector(tangent, forwardJitter);
      pos.y = getShoulderGroundY(pt.y, absLat) - 0.12;

      const headingAngle = Math.atan2(tangent.x, -tangent.z) + pseudoRand * Math.PI;
      const qHeading = new THREE.Quaternion().setFromAxisAngle(up, headingAngle);
      const qFinal = qHeading.clone().multiply(qCAD);

      // Asymmetric natural tree height & spread
      const scaleXZ = 1.25 + Math.abs(Math.cos(i * 3.7)) * 0.85;
      const scaleY = 1.35 + heightRand * 1.15;
      const scale = new THREE.Vector3(scaleXZ, scaleXZ, scaleY);

      matrices.push(new THREE.Matrix4().compose(pos, qFinal, scale));
    }
    return matrices;
  }, [qCAD]);

  // 2. Generate Shrub Matrices along road shoulders (dense low/mid-height organic variation)
  const shrubMatrices = useMemo(() => {
    const matrices: THREE.Matrix4[] = [];
    const SHRUB_COUNT = 56;
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i < SHRUB_COUNT; i++) {
      const t = 0.02 + (((i * 0.61803398875 + 0.17) % 1) * 0.955);
      const side = i % 2 === 0 ? -1 : 1;
      if (!isSightlineClear(t, side)) continue;
      const pt = HIGHWAY_SPLINE.getPointAt(t);
      const tangent = HIGHWAY_SPLINE.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, up).normalize();

      const pseudoRand = Math.cos(i * 24.123);
      const absLat = 9.7 + Math.abs(pseudoRand) * 6.8;
      const pos = pt.clone().addScaledVector(right, side * absLat);
      pos.y = getShoulderGroundY(pt.y, absLat) - 0.05;

      const headingAngle = Math.atan2(tangent.x, -tangent.z) + pseudoRand * 2.4;
      const qHeading = new THREE.Quaternion().setFromAxisAngle(up, headingAngle);
      const qFinal = qHeading.clone().multiply(qCAD);

      const scaleXZ = 0.95 + Math.abs(pseudoRand) * 0.9;
      const scaleZ = 0.85 + Math.abs(Math.sin(i * 5.4)) * 0.85;
      matrices.push(new THREE.Matrix4().compose(pos, qFinal, new THREE.Vector3(scaleXZ, scaleXZ, scaleZ)));
    }
    return matrices;
  }, [qCAD]);

  // 3. Generate Landscape Rock Matrices embedded cleanly into slope
  const rockMatrices = useMemo(() => {
    const matrices: THREE.Matrix4[] = [];
    const ROCK_COUNT = 32;
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i < ROCK_COUNT; i++) {
      const t = 0.04 + (((i * 0.61803398875 + 0.31) % 1) * 0.92);
      const pt = HIGHWAY_SPLINE.getPointAt(t);
      const tangent = HIGHWAY_SPLINE.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, up).normalize();

      const side = i % 2 === 0 ? 1 : -1;
      const pseudoRand = Math.sin(i * 45.678);
      const absLat = 15.5 + Math.abs(pseudoRand) * 14.5;

      const pos = pt.clone().addScaledVector(right, side * absLat);
      pos.y = getShoulderGroundY(pt.y, absLat) - 0.22;

      const headingAngle = Math.atan2(tangent.x, -tangent.z) + pseudoRand * Math.PI;
      const qHeading = new THREE.Quaternion().setFromAxisAngle(up, headingAngle);
      const qFinal = qHeading.clone().multiply(qCAD);

      const scaleVal = 1.3 + Math.abs(pseudoRand) * 1.45;
      const scale = new THREE.Vector3(scaleVal, scaleVal * 0.95, scaleVal * (0.65 + Math.abs(Math.cos(i)) * 0.4));

      matrices.push(new THREE.Matrix4().compose(pos, qFinal, scale));
    }
    return matrices;
  }, [qCAD]);

  // 4. Generate Streetlight Matrices on both road shoulders
  const streetlightMatrices = useMemo(() => {
    const matrices: THREE.Matrix4[] = [];
    const LIGHT_COUNT = 42;
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i < LIGHT_COUNT; i++) {
      const t = 0.02 + (i / (LIGHT_COUNT - 1)) * 0.96;
      const side = i % 2 === 0 ? -1 : 1;
      if (!isSightlineClear(t, side)) continue;
      const pt = HIGHWAY_SPLINE.getPointAt(t);
      const tangent = HIGHWAY_SPLINE.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, up).normalize();

      // Alternating left and right shoulders
      const lateralDist = side * 8.8; // Highway half width is 7.5, so 8.8 sits cleanly on shoulder

      const pos = pt.clone().addScaledVector(right, lateralDist);
      pos.y = pt.y;

      // Base heading aligned to road curve
      let headingAngle = Math.atan2(tangent.x, -tangent.z);
      // Streetlight arm points in +X. If on right side, rotate 180° so arm points inward toward road
      if (side === 1) {
        headingAngle += Math.PI;
      }

      const qHeading = new THREE.Quaternion().setFromAxisAngle(up, headingAngle);
      const qFinal = qHeading.clone().multiply(qCAD);

      const scale = new THREE.Vector3(1.35, 1.35, 1.35);
      matrices.push(new THREE.Matrix4().compose(pos, qFinal, scale));
    }
    return matrices;
  }, [qCAD]);

  // 5. Generate Guardrail Matrices along road shoulders
  const guardrailMatrices = useMemo(() => {
    const matrices: THREE.Matrix4[] = [];
    const SEGMENTS = 54;
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i < SEGMENTS; i++) {
      const t = 0.01 + (i / (SEGMENTS - 1)) * 0.98;
      const pt = HIGHWAY_SPLINE.getPointAt(t);
      const tangent = HIGHWAY_SPLINE.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, up).normalize();

      // Guardrails on both shoulders (lateral ±8.0)
      for (const side of [-1, 1]) {
        const pos = pt.clone().addScaledVector(right, side * 8.1);
        pos.y = pt.y + 0.1;

        // Guardrail CAD length is along X, so rotate 90° to align with tangent
        const headingAngle = Math.atan2(tangent.x, -tangent.z) + Math.PI / 2;
        const qHeading = new THREE.Quaternion().setFromAxisAngle(up, headingAngle);
        const qFinal = qHeading.clone().multiply(qCAD);

        const scale = new THREE.Vector3(1.05, 1.05, 1.05);
        matrices.push(new THREE.Matrix4().compose(pos, qFinal, scale));
      }
    }
    return matrices;
  }, [qCAD]);

  // 6. Generate Illuminated Planters flanking the 7 milestones
  const planterMatrices = useMemo(() => {
    const matrices: THREE.Matrix4[] = [];
    const up = new THREE.Vector3(0, 1, 0);

    for (let km = 1; km <= 7; km++) {
      const t = km / 7.0;
      const pt = HIGHWAY_SPLINE.getPointAt(t);
      const tangent = HIGHWAY_SPLINE.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, up).normalize();

      // Pair of planters: left and right
      for (const side of [-1, 1]) {
        const pos = pt.clone().addScaledVector(right, side * 8.5).addScaledVector(tangent, -4.0);
        pos.y = pt.y;

        const headingAngle = Math.atan2(tangent.x, -tangent.z);
        const qHeading = new THREE.Quaternion().setFromAxisAngle(up, headingAngle);
        const qFinal = qHeading.clone().multiply(qCAD);

        const scale = new THREE.Vector3(1.25, 1.25, 1.25);
        matrices.push(new THREE.Matrix4().compose(pos, qFinal, scale));
      }
    }
    return matrices;
  }, [qCAD]);

  // 7. Transition Tunnels positioned at chapter transition zones
  const tunnels = useMemo(() => {
    const tunnelData: { position: [number, number, number]; rotation: [number, number, number]; scale: [number, number, number] }[] = [];
    // Transition thresholds between key acts
    const transitionTs = [0.22, 0.50, 0.78];

    transitionTs.forEach((t) => {
      const pt = HIGHWAY_SPLINE.getPointAt(t);
      const tangent = HIGHWAY_SPLINE.getTangentAt(t).normalize();
      const headingAngle = Math.atan2(tangent.x, -tangent.z);

      tunnelData.push({
        position: [pt.x, pt.y, pt.z],
        rotation: [-Math.PI / 2, 0, headingAngle],
        scale: [1.85, 1.85, 1.85]
      });
    });

    return tunnelData;
  }, []);

  // 8. Holographic Milestone Markers (1 at each of the 7 milestones)
  const milestoneMarkers = useMemo(() => {
    const markers: { id: string; basePos: THREE.Vector3; initialRot: number }[] = [];
    const up = new THREE.Vector3(0, 1, 0);

    for (let km = 1; km <= 7; km++) {
      const t = km / 7.0;
      const pt = HIGHWAY_SPLINE.getPointAt(t);
      const tangent = HIGHWAY_SPLINE.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, up).normalize();

      // Positioned on the shoulder opposite or near the billboard
      const pos = pt.clone().addScaledVector(right, -9.2).addScaledVector(tangent, 2.0);
      pos.y = pt.y + 0.5;

      markers.push({
        id: `hologram-km-${km}`,
        basePos: pos,
        initialRot: Math.atan2(tangent.x, -tangent.z)
      });
    }
    return markers;
  }, []);

  // 9. Final Contact Pavilion at KM 7 Terminal
  const pavilionData = useMemo(() => {
    const pt = HIGHWAY_SPLINE.getPointAt(1.0);
    const tangent = HIGHWAY_SPLINE.getTangentAt(1.0).normalize();
    const headingAngle = Math.atan2(tangent.x, -tangent.z);

    return {
      position: [pt.x, pt.y, pt.z] as [number, number, number],
      rotation: [-Math.PI / 2, 0, headingAngle] as [number, number, number],
      scale: [2.3, 2.3, 2.3] as [number, number, number]
    };
  }, []);

  // Memoized cloned scene wrappers (created once per mount rather than on every JSX render)
  const tunnelClones = useMemo(
    () => tunnels.map(() => tunnelGLB.scene.clone(true)),
    [tunnels, tunnelGLB]
  );

  const markerClones = useMemo(
    () => milestoneMarkers.map(() => markerGLB.scene.clone(true)),
    [milestoneMarkers, markerGLB]
  );

  const pavilionClone = useMemo(
    () => pavilionGLB.scene.clone(true),
    [pavilionGLB]
  );

  // 10. Procedural Natural Grass Tufts, Wildflowers & Roadside Signs (Instanced, zero heavy shadows)
  const { grassMesh, flowerMesh, signPostMesh, signPlateMesh, proceduralDisposables } = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0);
    const dummy = new THREE.Object3D();

    // A) Natural Crossed-Blade Grass Tuft Geometry (12 triangles per tuft, shared across all instances)
    const createGrassTuftGeo = () => {
      const bladeW = 0.24;
      const bladeH = 0.72;
      const positions: number[] = [];
      const normals: number[] = [];
      const indices: number[] = [];
      const angles = [0, Math.PI / 3, (2 * Math.PI) / 3];
      angles.forEach((ang, idx) => {
        const dx = Math.cos(ang) * bladeW * 0.5;
        const dz = Math.sin(ang) * bladeW * 0.5;
        const tipShiftX = Math.cos(ang + 0.4) * 0.14;
        const tipShiftZ = Math.sin(ang + 0.4) * 0.14;
        const base = idx * 3;
        positions.push(-dx, 0, -dz, dx, 0, dz, tipShiftX, bladeH, tipShiftZ);
        normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
        indices.push(base, base + 1, base + 2);
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      geo.setIndex(indices);
      return geo;
    };

    const gGeo = createGrassTuftGeo();
    const gMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.9,
      metalness: 0.02,
      side: THREE.DoubleSide
    });
    const GRASS_COUNT = 240;
    const gMesh = new THREE.InstancedMesh(gGeo, gMat, GRASS_COUNT);
    gMesh.name = 'InstancedRoadsideGrass';
    gMesh.matrixAutoUpdate = false;
    const greenPalette = [
      new THREE.Color('#274D32'),
      new THREE.Color('#2F5D3A'),
      new THREE.Color('#396E47'),
      new THREE.Color('#204029')
    ];

    for (let i = 0; i < GRASS_COUNT; i++) {
      const t = 0.015 + (((i * 0.61803398875 + 0.43) % 1) * 0.96);
      const side = i % 2 === 0 ? -1 : 1;
      const r1 = Math.sin(i * 19.37 + 3.1);
      const r2 = Math.cos(i * 41.21 + 0.7);
      const absLat = 9.4 + Math.abs(r1) * 13.0;
      const pt = HIGHWAY_SPLINE.getPointAt(t);
      const tangent = HIGHWAY_SPLINE.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
      const pos = pt.clone().addScaledVector(right, side * absLat).addScaledVector(tangent, r2 * 2.5);
      pos.y = getShoulderGroundY(pt.y, absLat) - 0.02;

      dummy.position.copy(pos);
      dummy.rotation.set(r2 * 0.08, r1 * Math.PI, r1 * 0.08);
      const hScale = 0.65 + Math.abs(r2) * 1.1;
      const wScale = 0.8 + Math.abs(r1) * 0.85;
      dummy.scale.set(wScale, hScale, wScale);
      dummy.updateMatrix();
      gMesh.setMatrixAt(i, dummy.matrix);
      gMesh.setColorAt(i, greenPalette[i % greenPalette.length]);
    }
    gMesh.instanceMatrix.needsUpdate = true;
    if (gMesh.instanceColor) gMesh.instanceColor.needsUpdate = true;

    // B) Occasional Subtle Wildflower Clusters tucked near vegetation edges
    const fGeo = new THREE.DodecahedronGeometry(0.14, 0);
    const fMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.75,
      metalness: 0.05
    });
    const FLOWER_COUNT = 84;
    const fMesh = new THREE.InstancedMesh(fGeo, fMat, FLOWER_COUNT);
    fMesh.name = 'InstancedRoadsideWildflowers';
    fMesh.matrixAutoUpdate = false;
    const flowerPalette = [
      new THREE.Color('#F2F4F7'), // Crisp Ivory
      new THREE.Color('#E0BE68'), // Soft Amber
      new THREE.Color('#C62836')  // Subtle Racing Red
    ];

    for (let i = 0; i < FLOWER_COUNT; i++) {
      const t = 0.03 + (((i * 0.61803398875 + 0.71) % 1) * 0.93);
      const side = i % 3 === 0 ? -1 : 1;
      const r1 = Math.sin(i * 73.11 + 5.2);
      const r2 = Math.cos(i * 11.43);
      const absLat = 10.2 + Math.abs(r1) * 9.5;
      const pt = HIGHWAY_SPLINE.getPointAt(t);
      const tangent = HIGHWAY_SPLINE.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
      const pos = pt.clone().addScaledVector(right, side * absLat).addScaledVector(tangent, r2 * 2.0);
      pos.y = getShoulderGroundY(pt.y, absLat) + 0.36;

      dummy.position.copy(pos);
      dummy.rotation.set(0, r1 * Math.PI, 0);
      const s = 0.75 + Math.abs(r2) * 0.65;
      dummy.scale.set(s, s * 0.85, s);
      dummy.updateMatrix();
      fMesh.setMatrixAt(i, dummy.matrix);
      fMesh.setColorAt(i, flowerPalette[i % flowerPalette.length]);
    }
    fMesh.instanceMatrix.needsUpdate = true;
    if (fMesh.instanceColor) fMesh.instanceColor.needsUpdate = true;

    // C) Roadside Sector & Curve Signposts (outside billboard sightline windows)
    const spGeo = new THREE.CylinderGeometry(0.08, 0.09, 2.2, 6);
    const spMat = new THREE.MeshStandardMaterial({ color: '#171B20', metalness: 0.7, roughness: 0.35 });
    const splGeo = new THREE.BoxGeometry(0.95, 0.7, 0.08);
    const splMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', metalness: 0.15, roughness: 0.45 });

    const signTransforms: { pos: THREE.Vector3; rotY: number; isRed: boolean }[] = [];
    for (let i = 0; i < 24; i++) {
      const t = 0.05 + (i / 23) * 0.89;
      const side = i % 2 === 0 ? -1 : 1;
      if (!isSightlineClear(t, side)) continue;
      const pt = HIGHWAY_SPLINE.getPointAt(t);
      const tangent = HIGHWAY_SPLINE.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
      const pos = pt.clone().addScaledVector(right, side * 9.15);
      pos.y = getShoulderGroundY(pt.y, 9.15);
      const rotY = Math.atan2(tangent.x, tangent.z) + (side === 1 ? -0.25 : 0.25);
      signTransforms.push({ pos, rotY, isRed: i % 2 === 0 });
    }

    const spMesh = new THREE.InstancedMesh(spGeo, spMat, Math.max(1, signTransforms.length));
    const splMesh = new THREE.InstancedMesh(splGeo, splMat, Math.max(1, signTransforms.length));
    spMesh.name = 'InstancedSignPosts';
    splMesh.name = 'InstancedSignPlates';
    spMesh.matrixAutoUpdate = false;
    splMesh.matrixAutoUpdate = false;

    const redSign = new THREE.Color('#C62836');
    const iceSign = new THREE.Color('#F2F4F7');

    signTransforms.forEach((item, idx) => {
      dummy.position.set(item.pos.x, item.pos.y + 1.1, item.pos.z);
      dummy.rotation.set(0, item.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      spMesh.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(item.pos.x, item.pos.y + 2.05, item.pos.z);
      dummy.updateMatrix();
      splMesh.setMatrixAt(idx, dummy.matrix);
      splMesh.setColorAt(idx, item.isRed ? redSign : iceSign);
    });
    spMesh.instanceMatrix.needsUpdate = true;
    splMesh.instanceMatrix.needsUpdate = true;
    if (splMesh.instanceColor) splMesh.instanceColor.needsUpdate = true;

    return {
      grassMesh: gMesh,
      flowerMesh: fMesh,
      signPostMesh: spMesh,
      signPlateMesh: splMesh,
      proceduralDisposables: [gGeo, gMat, gMesh, fGeo, fMat, fMesh, spGeo, spMat, spMesh, splGeo, splMat, splMesh]
    };
  }, []);

  useEffect(() => {
    return () => {
      proceduralDisposables.forEach((obj) => obj.dispose());
    };
  }, [proceduralDisposables]);

  // Adaptive mobile GPU vegetation density (preserves balanced 7-KM coverage with zero buffer churn)
  useEffect(() => {
    grassMesh.count = isMobileViewport ? 132 : 240;
    flowerMesh.count = isMobileViewport ? 46 : 84;
  }, [grassMesh, flowerMesh, isMobileViewport]);

  // Frame animations (pause-aware wind sway & hologram rotation/hover)
  useFrame((_state, delta) => {
    if (isJourneyPaused) return;
    const dt = Math.min(delta, 0.1);
    windPhaseRef.current += dt;
    const elapsed = windPhaseRef.current;

    // Organic wind sway for trees
    if (treesGroupRef.current) {
      treesGroupRef.current.rotation.z = Math.sin(elapsed * 0.75) * 0.006;
      treesGroupRef.current.rotation.x = Math.cos(elapsed * 0.55) * 0.005;
    }

    // Hologram floating and spinning
    hologramRefs.current.forEach((markerGroup, idx) => {
      if (!markerGroup) return;
      const marker = milestoneMarkers[idx];
      if (!marker) return;

      // Vertical sine float
      markerGroup.position.y = marker.basePos.y + Math.sin(elapsed * 1.3 + idx * 0.8) * 0.18;
      // Continuous slow rotation
      markerGroup.rotation.y += dt * 0.45;
    });
  });

  return (
    <group name="HighwayEnvironmentAssets">
      {/* 0. Sculpted Grounded Embankment & Natural Deep Green Turf Verges */}
      <mesh geometry={embankmentGeo}>
        <meshStandardMaterial color="#B0B8C2" roughness={0.94} metalness={0.04} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={turfGeo}>
        <meshStandardMaterial color="#2D4C36" roughness={0.95} metalness={0.02} side={THREE.DoubleSide} />
      </mesh>

      {/* 1. Signature Hybrid Trees (Instanced) */}
      <group ref={treesGroupRef}>
        <InstancedGLB scene={treeGLB.scene} matrices={treeMatrices} name="InstancedHybridTrees" activeRatio={isMobileViewport ? 0.56 : 1.0} />
      </group>

      {/* 2. Roadside Shrub Clusters (Instanced) */}
      <InstancedGLB scene={shrubGLB.scene} matrices={shrubMatrices} name="InstancedShrubs" activeRatio={isMobileViewport ? 0.56 : 1.0} />

      {/* 2b. Procedural Instanced Natural Grass Tufts, Wildflowers & Roadside Signs */}
      <primitive object={grassMesh} />
      <primitive object={flowerMesh} />
      <primitive object={signPostMesh} />
      <primitive object={signPlateMesh} />

      {/* 3. Landscape Rocks (Instanced) */}
      <InstancedGLB scene={rockGLB.scene} matrices={rockMatrices} name="InstancedRocks" activeRatio={isMobileViewport ? 0.56 : 1.0} />

      {/* 4. Cool White Red-Edge Streetlights (Instanced) */}
      <InstancedGLB scene={streetlightGLB.scene} matrices={streetlightMatrices} name="InstancedStreetlights" />

      {/* 5. Modular Guardrails (Instanced) */}
      <InstancedGLB scene={guardrailGLB.scene} matrices={guardrailMatrices} name="InstancedGuardrails" />

      {/* 6. Illuminated Planters (Instanced) */}
      <InstancedGLB scene={planterGLB.scene} matrices={planterMatrices} name="InstancedPlanters" />

      {/* 7. Chapter Transition Tunnels (Set-Pieces) */}
      <group name="TransitionTunnels">
        {tunnels.map((t, idx) => (
          <group key={idx} position={t.position} rotation={t.rotation} scale={t.scale}>
            <primitive object={tunnelClones[idx]} />
          </group>
        ))}
      </group>

      {/* 8. Holographic Milestone Markers (Animated Floating Beacons) */}
      <group name="MilestoneHolograms">
        {milestoneMarkers.map((marker, idx) => (
          <group
            key={marker.id}
            ref={(el) => (hologramRefs.current[idx] = el)}
            position={[marker.basePos.x, marker.basePos.y, marker.basePos.z]}
            rotation={[0, marker.initialRot, 0]}
          >
            {/* Orient CAD Z-up to Three.js Y-up */}
            <group rotation={[-Math.PI / 2, 0, 0]} scale={[1.25, 1.25, 1.25]}>
              <primitive object={markerClones[idx]} />
            </group>
            {/* Holographic Point Light Accent */}
            <pointLight color="#C62836" intensity={1.8} distance={8} position={[0, 1.2, 0]} />
          </group>
        ))}
      </group>

      {/* 9. Final Contact Pavilion at KM 7 Destination */}
      <group
        name="FinalContactPavilion"
        position={pavilionData.position}
        rotation={pavilionData.rotation}
        scale={pavilionData.scale}
      >
        <primitive object={pavilionClone} />
        <pointLight color="#F1F5F7" intensity={2.5} distance={30} position={[0, 4, 0]} />
        <pointLight color="#C62836" intensity={1.2} distance={20} position={[0, 1, 0]} />
      </group>
    </group>
  );
};
