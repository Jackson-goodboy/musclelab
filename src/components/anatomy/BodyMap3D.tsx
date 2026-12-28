import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCw } from 'lucide-react';
import { JOINT_MAP } from '../../data/joints';
import { MUSCLE_MAP } from '../../data/muscles';

type LayerMode = 'both' | 'muscles' | 'joints';

interface MuscleSpec3D {
  id: string;
  pos: [number, number, number];
  scale: [number, number, number];
  rot?: [number, number, number];
  bilateral?: boolean;
}

interface JointSpec3D {
  id: string;
  pos: [number, number, number];
  bilateral?: boolean;
  radius?: number;
}

// 32 anatomical muscle volumes mapped onto the 3D body (x = right side, mirrored when bilateral)
const MUSCLE_SPECS_3D: MuscleSpec3D[] = [
  // Chest
  { id: 'pectoralis_clavicular', pos: [0.095, 1.375, 0.095], scale: [0.088, 0.036, 0.042], rot: [0, 0.18, -0.15], bilateral: true },
  { id: 'pectoralis_sternal', pos: [0.098, 1.305, 0.11], scale: [0.098, 0.068, 0.052], rot: [0.1, 0.15, 0.06], bilateral: true },
  // Shoulders
  { id: 'deltoid_anterior', pos: [0.215, 1.375, 0.045], scale: [0.052, 0.068, 0.052], rot: [0.15, 0.25, -0.18], bilateral: true },
  { id: 'deltoid_lateral', pos: [0.248, 1.375, 0.0], scale: [0.048, 0.075, 0.054], rot: [0, 0, -0.2], bilateral: true },
  { id: 'deltoid_posterior', pos: [0.215, 1.375, -0.05], scale: [0.052, 0.066, 0.05], rot: [-0.15, -0.2, -0.15], bilateral: true },
  // Arms
  { id: 'biceps_brachii', pos: [0.268, 1.21, 0.036], scale: [0.042, 0.105, 0.042], rot: [0, 0, -0.08], bilateral: true },
  { id: 'brachialis', pos: [0.292, 1.195, 0.008], scale: [0.028, 0.082, 0.032], rot: [0, 0, -0.08], bilateral: true },
  { id: 'triceps_long', pos: [0.255, 1.215, -0.042], scale: [0.036, 0.105, 0.038], rot: [0, 0, -0.08], bilateral: true },
  { id: 'triceps_lateral', pos: [0.29, 1.225, -0.026], scale: [0.032, 0.085, 0.034], rot: [0, 0, -0.1], bilateral: true },
  { id: 'triceps_medial', pos: [0.278, 1.135, -0.034], scale: [0.03, 0.048, 0.03], bilateral: true },
  { id: 'forearm_flexors', pos: [0.305, 0.99, 0.024], scale: [0.036, 0.115, 0.036], rot: [0, 0, -0.12], bilateral: true },
  { id: 'forearm_extensors', pos: [0.315, 0.99, -0.022], scale: [0.035, 0.115, 0.035], rot: [0, 0, -0.12], bilateral: true },
  // Core & Front Torso
  { id: 'serratus_anterior', pos: [0.165, 1.21, 0.042], scale: [0.035, 0.068, 0.055], rot: [0, 0.6, 0.12], bilateral: true },
  { id: 'rectus_abdominis', pos: [0.045, 1.09, 0.108], scale: [0.048, 0.16, 0.036], bilateral: true },
  { id: 'obliques', pos: [0.135, 1.07, 0.055], scale: [0.046, 0.135, 0.065], rot: [0, 0.45, 0.08], bilateral: true },
  { id: 'hip_flexors', pos: [0.115, 0.915, 0.08], scale: [0.052, 0.062, 0.048], rot: [0.15, 0.2, -0.2], bilateral: true },
  // Back
  { id: 'trapezius_upper', pos: [0.085, 1.455, -0.048], scale: [0.095, 0.05, 0.048], rot: [-0.2, 0, -0.45], bilateral: true },
  { id: 'trapezius_middle', pos: [0.075, 1.355, -0.092], scale: [0.082, 0.055, 0.04], bilateral: true },
  { id: 'trapezius_lower', pos: [0.045, 1.245, -0.092], scale: [0.052, 0.092, 0.035], rot: [0, 0, 0.2], bilateral: true },
  { id: 'rhomboids', pos: [0.095, 1.315, -0.088], scale: [0.052, 0.055, 0.032], bilateral: true },
  { id: 'teres_major', pos: [0.165, 1.31, -0.072], scale: [0.048, 0.038, 0.038], rot: [0, -0.3, 0.3], bilateral: true },
  { id: 'latissimus_dorsi', pos: [0.138, 1.185, -0.078], scale: [0.078, 0.135, 0.055], rot: [0, -0.35, 0.2], bilateral: true },
  { id: 'erector_spinae', pos: [0.048, 1.045, -0.095], scale: [0.046, 0.125, 0.042], bilateral: true },
  // Glutes
  { id: 'gluteus_medius', pos: [0.145, 0.945, -0.058], scale: [0.055, 0.058, 0.052], rot: [0, -0.3, 0.1], bilateral: true },
  { id: 'gluteus_maximus', pos: [0.095, 0.865, -0.098], scale: [0.092, 0.098, 0.078], bilateral: true },
  // Legs
  { id: 'quadriceps_rectus', pos: [0.105, 0.68, 0.078], scale: [0.046, 0.175, 0.046], bilateral: true },
  { id: 'quadriceps_vastus', pos: [0.142, 0.665, 0.036], scale: [0.056, 0.185, 0.068], bilateral: true },
  { id: 'hip_adductors', pos: [0.062, 0.72, 0.025], scale: [0.046, 0.145, 0.056], rot: [0, 0, 0.12], bilateral: true },
  { id: 'hamstrings', pos: [0.108, 0.665, -0.068], scale: [0.068, 0.18, 0.058], bilateral: true },
  { id: 'tibialis_anterior', pos: [0.112, 0.285, 0.045], scale: [0.032, 0.14, 0.034], bilateral: true },
  { id: 'gastrocnemius', pos: [0.108, 0.34, -0.055], scale: [0.052, 0.105, 0.052], bilateral: true },
  { id: 'soleus', pos: [0.108, 0.215, -0.044], scale: [0.038, 0.095, 0.038], bilateral: true },
];

// 12 core biomechanical joint nodes
const JOINT_SPECS_3D: JointSpec3D[] = [
  { id: 'cervical_spine', pos: [0, 1.53, 0], radius: 0.038 },
  { id: 'scapulothoracic', pos: [0.11, 1.34, -0.105], bilateral: true, radius: 0.034 },
  { id: 'glenohumeral', pos: [0.225, 1.385, 0.0], bilateral: true, radius: 0.042 },
  { id: 'elbow', pos: [0.285, 1.1, 0.0], bilateral: true, radius: 0.034 },
  { id: 'wrist', pos: [0.33, 0.855, 0.01], bilateral: true, radius: 0.028 },
  { id: 'thoracic_spine', pos: [0, 1.26, -0.075], radius: 0.04 },
  { id: 'lumbar_spine', pos: [0, 1.03, -0.075], radius: 0.042 },
  { id: 'sacroiliac', pos: [0.065, 0.935, -0.088], bilateral: true, radius: 0.032 },
  { id: 'hip', pos: [0.115, 0.89, 0.005], bilateral: true, radius: 0.046 },
  { id: 'knee', pos: [0.11, 0.475, 0.015], bilateral: true, radius: 0.042 },
  { id: 'ankle', pos: [0.11, 0.11, 0.0], bilateral: true, radius: 0.034 },
  { id: 'foot_arch', pos: [0.11, 0.038, 0.065], bilateral: true, radius: 0.028 },
];

interface BodyMap3DProps {
  selectedKind: 'muscle' | 'joint';
  selectedMuscleId: string;
  selectedJointId: string;
  onSelectMuscle: (id: string) => void;
  onSelectJoint: (id: string) => void;
}

export const BodyMap3D: React.FC<BodyMap3DProps> = ({
  selectedKind,
  selectedMuscleId,
  selectedJointId,
  onSelectMuscle,
  onSelectJoint,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [layerMode, setLayerMode] = useState<LayerMode>('both');
  const [autoSpin, setAutoSpin] = useState(false);
  const [hovered, setHovered] = useState<{ kind: 'muscle' | 'joint'; id: string } | null>(null);

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const muscleMeshesRef = useRef<Map<string, THREE.Mesh[]>>(new Map());
  const jointMeshesRef = useRef<Map<string, THREE.Mesh[]>>(new Map());
  const muscleGroupRef = useRef<THREE.Group | null>(null);
  const jointGroupRef = useRef<THREE.Group | null>(null);

  // Refs for latest callbacks/state inside Three.js event handlers
  const callbacksRef = useRef({ onSelectMuscle, onSelectJoint });
  callbacksRef.current = { onSelectMuscle, onSelectJoint };
  const autoSpinRef = useRef(autoSpin);
  autoSpinRef.current = autoSpin;
  const layerModeRef = useRef(layerMode);
  layerModeRef.current = layerMode;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 520;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0B0E14');

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
    camera.position.set(0, 1.15, 2.95);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.96, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 1.45;
    controls.maxDistance = 4.4;
    controls.maxPolarAngle = Math.PI * 0.88;
    controls.minPolarAngle = Math.PI * 0.12;
    controls.update();
    controlsRef.current = controls;

    // 3-point studio lighting for crisp anatomical readability
    scene.add(new THREE.AmbientLight(0xcbd5e1, 0.65));

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(2.2, 3.2, 2.8);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.55);
    fillLight.position.set(-2.5, 1.6, 1.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xc8f542, 0.45);
    rimLight.position.set(0, 2.4, -2.8);
    scene.add(rimLight);

    // Subtle circular platform grid at feet
    const ringGeo = new THREE.RingGeometry(0.42, 0.44, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x263142,
      side: THREE.DoubleSide,
    });
    const floorRing = new THREE.Mesh(ringGeo, ringMat);
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = 0.005;
    scene.add(floorRing);

    const grid = new THREE.PolarGridHelper(0.65, 12, 4, 48, 0x1a222f, 0x151b26);
    grid.position.y = 0.002;
    scene.add(grid);

    // Base athletic mannequin skeleton/core silhouette
    const bodyBaseMat = new THREE.MeshStandardMaterial({
      color: 0x161d28,
      roughness: 0.72,
      metalness: 0.18,
    });

    const bodyGroup = new THREE.Group();
    const addPart = (
      geo: THREE.BufferGeometry,
      pos: [number, number, number],
      scale: [number, number, number] = [1, 1, 1],
      rot: [number, number, number] = [0, 0, 0]
    ) => {
      const m = new THREE.Mesh(geo, bodyBaseMat);
      m.position.set(...pos);
      m.scale.set(...scale);
      m.rotation.set(...rot);
      bodyGroup.add(m);
    };

    const sphereGeo = new THREE.SphereGeometry(1, 20, 16);
    const capsuleGeo = new THREE.CapsuleGeometry(1, 1, 10, 16);

    // Head & Neck
    addPart(sphereGeo, [0, 1.67, 0], [0.088, 0.115, 0.098]);
    addPart(capsuleGeo, [0, 1.51, 0], [0.052, 0.07, 0.054]);
    // Ribcage / Torso / Pelvis
    addPart(sphereGeo, [0, 1.31, -0.005], [0.178, 0.165, 0.112]);
    addPart(capsuleGeo, [0, 1.11, -0.005], [0.132, 0.14, 0.095]);
    addPart(sphereGeo, [0, 0.92, -0.01], [0.158, 0.095, 0.102]);

    // Bilateral Limbs
    for (const sign of [1, -1]) {
      // Upper arm
      addPart(capsuleGeo, [sign * 0.268, 1.22, -0.005], [0.044, 0.135, 0.044], [0, 0, sign * -0.09]);
      // Forearm
      addPart(capsuleGeo, [sign * 0.308, 0.975, 0.004], [0.034, 0.125, 0.034], [0, 0, sign * -0.12]);
      // Hand
      addPart(sphereGeo, [sign * 0.34, 0.81, 0.015], [0.028, 0.055, 0.018], [0, 0, sign * -0.1]);
      // Thigh
      addPart(capsuleGeo, [sign * 0.108, 0.68, 0.0], [0.072, 0.185, 0.074]);
      // Shin
      addPart(capsuleGeo, [sign * 0.108, 0.295, -0.005], [0.046, 0.175, 0.048]);
      // Foot
      addPart(sphereGeo, [sign * 0.108, 0.042, 0.048], [0.045, 0.032, 0.1]);
    }
    scene.add(bodyGroup);

    // Build 32 clickable 3D muscles
    const muscleGroup = new THREE.Group();
    muscleGroupRef.current = muscleGroup;
    const muscleMap = new Map<string, THREE.Mesh[]>();

    for (const spec of MUSCLE_SPECS_3D) {
      const signs = spec.bilateral ? [1, -1] : [1];
      const meshes: THREE.Mesh[] = [];
      for (const sign of signs) {
        const mat = new THREE.MeshStandardMaterial({
          color: 0x2a3547,
          roughness: 0.55,
          metalness: 0.12,
          transparent: true,
          opacity: 0.94,
        });
        const mesh = new THREE.Mesh(sphereGeo, mat);
        mesh.position.set(spec.pos[0] * sign, spec.pos[1], spec.pos[2]);
        mesh.scale.set(...spec.scale);
        if (spec.rot) {
          mesh.rotation.set(spec.rot[0], spec.rot[1] * sign, spec.rot[2] * sign);
        }
        mesh.userData = { kind: 'muscle', id: spec.id };
        muscleGroup.add(mesh);
        meshes.push(mesh);
      }
      muscleMap.set(spec.id, meshes);
    }
    muscleMeshesRef.current = muscleMap;
    scene.add(muscleGroup);

    // Build 12 clickable 3D joint nodes (core sphere + articulated halo ring)
    const jointGroup = new THREE.Group();
    jointGroupRef.current = jointGroup;
    const jointMap = new Map<string, THREE.Mesh[]>();
    const torusGeo = new THREE.TorusGeometry(1.38, 0.14, 10, 24);

    for (const spec of JOINT_SPECS_3D) {
      const jointInfo = JOINT_MAP[spec.id];
      const baseColor = jointInfo?.role === 'mobility' ? 0x38bdf8 : 0xf59e0b;
      const signs = spec.bilateral ? [1, -1] : [1];
      const meshes: THREE.Mesh[] = [];
      const r = spec.radius ?? 0.036;

      for (const sign of signs) {
        const mat = new THREE.MeshStandardMaterial({
          color: baseColor,
          emissive: baseColor,
          emissiveIntensity: 0.45,
          roughness: 0.25,
          metalness: 0.2,
          depthTest: true,
        });
        const core = new THREE.Mesh(sphereGeo, mat);
        core.position.set(spec.pos[0] * sign, spec.pos[1], spec.pos[2]);
        core.scale.setScalar(r);
        core.userData = { kind: 'joint', id: spec.id, isRing: false };

        const ringMatNode = new THREE.MeshBasicMaterial({
          color: baseColor,
          transparent: true,
          opacity: 0.75,
        });
        const ring = new THREE.Mesh(torusGeo, ringMatNode);
        ring.rotation.x = Math.PI / 2;
        core.add(ring);

        jointGroup.add(core);
        meshes.push(core);
      }
      jointMap.set(spec.id, meshes);
    }
    jointMeshesRef.current = jointMap;
    scene.add(jointGroup);

    // Raycasting for hover & click
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const getHit = (clientX: number, clientY: number): { kind: 'muscle' | 'joint'; id: string } | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const mode = layerModeRef.current;
      // Prioritize joint nodes when visible so joints nestled inside muscles are always easy to tap!
      if (mode === 'both' || mode === 'joints') {
        const jointHits = raycaster.intersectObjects(jointGroup.children, false);
        if (jointHits.length > 0) {
          const ud = jointHits[0].object.userData as { kind: 'joint'; id: string };
          if (ud?.id) return ud;
        }
      }

      if (mode === 'both' || mode === 'muscles') {
        const muscleHits = raycaster.intersectObjects(muscleGroup.children, false);
        if (muscleHits.length > 0) {
          const ud = muscleHits[0].object.userData as { kind: 'muscle'; id: string };
          if (ud?.id) return ud;
        }
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const hit = getHit(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      setHovered((prev) =>
        prev?.kind === hit?.kind && prev?.id === hit?.id ? prev : hit
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 6) return; // User was orbiting, not clicking
      const hit = getHit(e.clientX, e.clientY);
      if (!hit) return;
      if (hit.kind === 'muscle') {
        callbacksRef.current.onSelectMuscle(hit.id);
      } else {
        callbacksRef.current.onSelectJoint(hit.id);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Resize observer
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Render loop
    let animId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      animId = window.requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      controls.autoRotate = autoSpinRef.current;
      controls.autoRotateSpeed = 1.8;
      controls.update();

      // Subtle pulse on selected joint
      jointMap.forEach((meshes) => {
        for (const m of meshes) {
          if (m.userData.isSelected) {
            const baseR = m.userData.baseRadius ?? 0.04;
            const pulse = 1 + Math.sin(elapsed * 4.5) * 0.14;
            m.scale.setScalar(baseR * pulse);
          }
        }
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Sync visual highlights & layer visibility whenever selection/hover/layer changes
  useEffect(() => {
    if (muscleGroupRef.current) {
      muscleGroupRef.current.visible = layerMode === 'both' || layerMode === 'muscles';
    }
    if (jointGroupRef.current) {
      jointGroupRef.current.visible = layerMode === 'both' || layerMode === 'joints';
    }

    const activeJointMuscles =
      selectedKind === 'joint'
        ? new Set(JOINT_MAP[selectedJointId]?.primaryMuscles ?? [])
        : new Set<string>();

    muscleMeshesRef.current.forEach((meshes, id) => {
      const isSelected = selectedKind === 'muscle' && selectedMuscleId === id;
      const isHovered = hovered?.kind === 'muscle' && hovered.id === id;
      const isLinkedToJoint = activeJointMuscles.has(id);

      for (const mesh of meshes) {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (isSelected) {
          mat.color.setHex(0xc8f542);
          mat.emissive.setHex(0x6b8a16);
          mat.emissiveIntensity = 0.65;
          mat.opacity = 1;
        } else if (isLinkedToJoint) {
          mat.color.setHex(0x38bdf8);
          mat.emissive.setHex(0x0c4a6e);
          mat.emissiveIntensity = 0.45;
          mat.opacity = 0.92;
        } else if (isHovered) {
          mat.color.setHex(0x64748b);
          mat.emissive.setHex(0x222c3c);
          mat.emissiveIntensity = 0.35;
          mat.opacity = 0.98;
        } else {
          mat.color.setHex(0x283345);
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
          mat.opacity = layerMode === 'both' && selectedKind === 'joint' ? 0.55 : 0.92;
        }
      }
    });

    jointMeshesRef.current.forEach((meshes, id) => {
      const info = JOINT_MAP[id];
      const baseColor = info?.role === 'mobility' ? 0x38bdf8 : 0xf59e0b;
      const spec = JOINT_SPECS_3D.find((s) => s.id === id);
      const baseR = spec?.radius ?? 0.036;
      const isSelected = selectedKind === 'joint' && selectedJointId === id;
      const isHovered = hovered?.kind === 'joint' && hovered.id === id;

      for (const mesh of meshes) {
        mesh.userData.isSelected = isSelected;
        mesh.userData.baseRadius = baseR;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        const ring = mesh.children[0] as THREE.Mesh | undefined;
        const ringMat = ring?.material as THREE.MeshBasicMaterial | undefined;

        if (isSelected) {
          mat.color.setHex(0xc8f542);
          mat.emissive.setHex(0xc8f542);
          mat.emissiveIntensity = 0.9;
          if (ringMat) ringMat.color.setHex(0xc8f542);
        } else if (isHovered) {
          mat.color.setHex(0xffffff);
          mat.emissive.setHex(baseColor);
          mat.emissiveIntensity = 0.8;
          mesh.scale.setScalar(baseR * 1.18);
          if (ringMat) ringMat.color.setHex(0xffffff);
        } else {
          mat.color.setHex(baseColor);
          mat.emissive.setHex(baseColor);
          mat.emissiveIntensity = 0.45;
          mesh.scale.setScalar(baseR);
          if (ringMat) ringMat.color.setHex(baseColor);
        }
      }
    });
  }, [selectedKind, selectedMuscleId, selectedJointId, hovered, layerMode]);

  const setCameraPreset = (preset: 'front' | 'back' | 'side') => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    setAutoSpin(false);
    if (preset === 'front') cam.position.set(0, 1.12, 2.95);
    if (preset === 'back') cam.position.set(0, 1.12, -2.95);
    if (preset === 'side') cam.position.set(2.95, 1.12, 0);
    ctrl.target.set(0, 0.96, 0);
    ctrl.update();
  };

  const hoveredLabel =
    hovered?.kind === 'muscle'
      ? MUSCLE_MAP[hovered.id]
        ? `${MUSCLE_MAP[hovered.id].nameZh} · ${MUSCLE_MAP[hovered.id].nameEn}`
        : null
      : hovered?.kind === 'joint'
      ? JOINT_MAP[hovered.id]
        ? `${JOINT_MAP[hovered.id].nameZh} · ${
            JOINT_MAP[hovered.id].role === 'mobility' ? '活动度主导' : '稳定性主导'
          }`
        : null
      : null;

  return (
    <div className="space-y-2.5">
      {/* Layer + Camera Preset Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#232A35] bg-[#11151B] p-2">
        <div className="flex items-center gap-1">
          {(
            [
              ['both', '肌群+关节'],
              ['muscles', '仅肌群'],
              ['joints', '仅关节'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setLayerMode(id)}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                layerMode === id
                  ? 'bg-[#C8F542] text-[#090B0E]'
                  : 'text-[#939EAE] hover:text-[#F3F5F8]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          {(
            [
              ['front', '正'],
              ['back', '背'],
              ['side', '侧'],
            ] as const
          ).map(([preset, label]) => (
            <button
              key={preset}
              type="button"
              onClick={() => setCameraPreset(preset)}
              className="rounded-md border border-[#232A35] bg-[#090B0E] px-2 py-1 text-xs text-[#CBD5E1] hover:border-[#C8F542] hover:text-[#C8F542]"
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setAutoSpin((s) => !s)}
            aria-label="自动旋转"
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs transition-colors ${
              autoSpin
                ? 'border-[#C8F542] bg-[#192014] text-[#C8F542]'
                : 'border-[#232A35] bg-[#090B0E] text-[#939EAE] hover:text-[#F3F5F8]'
            }`}
          >
            <RotateCw className={`h-3 w-3 ${autoSpin ? 'animate-spin' : ''}`} />
            旋转
          </button>
        </div>
      </div>

      {/* 3D WebGL Canvas */}
      <div className="relative overflow-hidden rounded-xl border border-[#1E2530] bg-[#0B0E14]">
        <div
          ref={containerRef}
          className="h-[460px] w-full sm:h-[520px]"
          style={{ touchAction: 'none' }}
        />

        {hoveredLabel && (
          <div className="pointer-events-none absolute top-2.5 left-2.5 rounded-lg border border-[#333D4D] bg-[#0D1117]/92 px-3 py-1.5 text-xs font-medium text-[#F3F5F8] shadow-lg backdrop-blur">
            {hoveredLabel}
          </div>
        )}

        <div className="pointer-events-none absolute right-2.5 bottom-2.5 left-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#939EAE]">
          <div className="flex items-center gap-3 rounded-md bg-[#090B0E]/80 px-2.5 py-1 backdrop-blur">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
              活动度关节
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
              稳定性关节
            </span>
          </div>
          <span className="rounded-md bg-[#090B0E]/80 px-2 py-1 backdrop-blur">
            拖动 360° 旋转 · 滚轮/双指缩放
          </span>
        </div>
      </div>
    </div>
  );
};
