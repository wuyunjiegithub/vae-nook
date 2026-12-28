import React, { Component, ReactNode, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { useFrame } from '@react-three/fiber';
import { Html, useAnimations, useGLTF } from '@react-three/drei';
import { useNookStore } from '../store/useNookStore';
import { GromitActionType } from '../types/archive';
import {
  findGromitFloor1Path,
  GROMIT_BALL_LAND,
  GROMIT_BED_POS,
  GROMIT_BOWL_STAND,
  GROMIT_BOWL_WORLD,
  GROMIT_CD_SPOT,
  GROMIT_COFFEE_SPOT,
  GROMIT_RUG_SPOT,
  GROMIT_WINDOW_SPOT,
  resolveGromitCollisions,
  snapGromitWalkable,
  Vec2,
} from './floor1Nav';
import { gromitMotionRef } from './gromitMotionRef';
import { keeperMotionRef } from './keeperMotionRef';

interface GromitManifest {
  gromitModel?: string | null;
  gromitScale?: number;
  gromitYOffset?: number;
  gromitRotationY?: number;
}

class GromitGlbErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Auto-normalized sculpted Q-version Gromit .glb with smooth 'Run' / 'Idle' skeletal animation blending! */
const CustomGlbGromitMesh: React.FC<{
  url: string;
  scaleMult: number;
  yOffset: number;
  rotY: number;
  isMovingRef: React.MutableRefObject<boolean>;
  actionRef: React.MutableRefObject<GromitActionType>;
  isPlaying: boolean;
}> = ({ url, scaleMult, yOffset, rotY, isMovingRef, actionRef, isPlaying }) => {
  const groupRef = useRef<THREE.Group>(null);
  const gltf = useGLTF(url);
  const { actions, names } = useAnimations(gltf.animations, groupRef);
  const activeClipRef = useRef<string | null>(null);

  const { clonedScene, normScale, centerOffset } = useMemo(() => {
    const clone = cloneSkinned(gltf.scene);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.frustumCulled = false;
      }
    });
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.y, size.x, size.z, 0.01);
    const targetHeight = 0.56;
    const s = (targetHeight / maxDim) * scaleMult;
    return {
      clonedScene: clone,
      normScale: s,
      centerOffset: new THREE.Vector3(-center.x * s, -box.min.y * s + yOffset, -center.z * s),
    };
  }, [gltf.scene, scaleMult, yOffset]);

  useFrame(() => {
    if (names.length === 0) return;
    const runClip = names.find((n) => /run|walk|hop|trot/i.test(n));
    const idleClip = names.find((n) => /idle|sit|breath/i.test(n)) ?? names[0];
    const targetName = isMovingRef.current && runClip ? runClip : idleClip;

    if (targetName !== activeClipRef.current) {
      const prev = activeClipRef.current ? actions[activeClipRef.current] : null;
      const next = actions[targetName];
      if (prev && prev !== next) prev.fadeOut(0.26);
      if (next) next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(0.26).play();
      activeClipRef.current = targetName;
    }

    const act = actions[targetName];
    if (act) {
      if (targetName === runClip) {
        act.timeScale = actionRef.current === 'play' ? 1.55 : 1.25;
      } else {
        const a = actionRef.current;
        act.timeScale =
          a === 'play'
            ? 3.0
            : a === 'pet'
              ? 2.6
              : a === 'treat'
                ? 2.2
                : a === 'sing'
                  ? 1.9
                  : isPlaying
                    ? 1.45
                    : 1.0;
      }
    }
  });

  return (
    <group ref={groupRef} rotation={[0, rotY, 0]}>
      <primitive object={clonedScene} position={centerOffset} scale={normScale} />
    </group>
  );
};

/** 3D Extruded Pink Heart Burst rising above Gromit when petted */
const HeartBurstParticles: React.FC<{ active: boolean }> = ({ active }) => {
  const groupRef = useRef<THREE.Group>(null);
  const heartGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.028);
    s.bezierCurveTo(-0.042, 0.008, -0.046, 0.044, -0.02, 0.046);
    s.bezierCurveTo(-0.006, 0.047, 0, 0.032, 0, 0.026);
    s.bezierCurveTo(0, 0.032, 0.006, 0.047, 0.02, 0.046);
    s.bezierCurveTo(0.046, 0.044, 0.042, 0.008, 0, -0.028);
    return new THREE.ExtrudeGeometry(s, {
      depth: 0.014,
      bevelEnabled: true,
      bevelSize: 0.004,
      bevelThickness: 0.004,
    });
  }, []);
  useEffect(() => () => heartGeo.dispose(), [heartGeo]);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.children.forEach((child, i) => {
      const cyc = (t * 0.65 + i * 0.19) % 1;
      const angle = i * 1.15 + t * 1.1;
      const rad = 0.14 + cyc * 0.22;
      child.position.set(Math.cos(angle) * rad, 0.42 + cyc * 0.62, Math.sin(angle) * rad);
      child.rotation.y = t * 2.2 + i;
      const sc = active ? Math.sin(cyc * Math.PI) * 1.15 : 0;
      child.scale.setScalar(Math.max(0.0001, sc));
    });
  });

  return (
    <group ref={groupRef} visible={active}>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} geometry={heartGeo}>
          <meshStandardMaterial
            color={i % 2 === 0 ? '#ff6b9d' : '#ff9ec0'}
            emissive="#ff4d88"
            emissiveIntensity={0.65}
            roughness={0.3}
          />
        </mesh>
      ))}
    </group>
  );
};

/** 3D Golden Star Sparkles above Gromit when munching his biscuit */
const TreatStarsFx: React.FC<{ active: boolean }> = ({ active }) => {
  const starsRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!starsRef.current) return;
    const t = clock.getElapsedTime();
    starsRef.current.children.forEach((child, i) => {
      const cyc = (t * 0.85 + i * 0.17) % 1;
      const ang = i * 0.95 + t * 1.5;
      const r = 0.12 + cyc * 0.28;
      child.position.set(Math.cos(ang) * r, 0.36 + cyc * 0.55, Math.sin(ang) * r + 0.08);
      child.rotation.set(t * 3, t * 2.4, i);
      const sc = active ? Math.sin(cyc * Math.PI) * 0.9 : 0;
      child.scale.setScalar(Math.max(0.0001, sc));
    });
  });

  return (
    <group ref={starsRef} visible={active}>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i}>
          <octahedronGeometry args={[0.028, 0]} />
          <meshStandardMaterial color="#ffe38a" emissive="#ffb830" emissiveIntensity={1.1} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

/** 3D Golden Dog-Bone Biscuit arcing cleanly into Gromit's ceramic bowl in world space! */
const BowlBoneBiscuitFx: React.FC<{ active: boolean; seq: number }> = ({ active, seq }) => {
  const boneRef = useRef<THREE.Group>(null);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    if (active) startTimeRef.current = performance.now();
  }, [active, seq]);

  useFrame(({ clock }) => {
    if (!boneRef.current || !active) return;
    const t = clock.getElapsedTime();
    const elapsed = (performance.now() - startTimeRef.current) / 1000;
    const u = Math.min(1, elapsed / 0.72);
    // Arc from open center air directly into Gromit's ceramic bowl at GROMIT_BOWL_WORLD
    const bx = THREE.MathUtils.lerp(1.35, GROMIT_BOWL_WORLD[0], u);
    const bz = THREE.MathUtils.lerp(1.95, GROMIT_BOWL_WORLD[1], u);
    const by = 0.145 + Math.sin(u * Math.PI) * 0.45 + (u >= 1 ? Math.abs(Math.sin(t * 9)) * 0.02 : 0);
    boneRef.current.position.set(bx, by, bz);
    boneRef.current.rotation.set(u * Math.PI * 2, t * 2.5, 0.25);
  });

  return (
    <group ref={boneRef} visible={active}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <capsuleGeometry args={[0.022, 0.085, 6, 10]} />
        <meshStandardMaterial color="#f5b95b" emissive="#d98b26" emissiveIntensity={0.28} roughness={0.55} />
      </mesh>
      {[
        [-0.052, 0.016, 0],
        [-0.052, -0.016, 0],
        [0.052, 0.016, 0],
        [0.052, -0.016, 0],
      ].map(([x, y, z], idx) => (
        <mesh key={idx} position={[x, y, z]}>
          <sphereGeometry args={[0.021, 8, 8]} />
          <meshStandardMaterial color="#f5b95b" emissive="#d98b26" emissiveIntensity={0.28} roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
};

/** 3D Bouncy Lime-Gold Tennis Ball tossed onto the open woven rug for Gromit to chase! */
const RugFetchBallFx: React.FC<{ active: boolean; seq: number }> = ({ active, seq }) => {
  const ballRef = useRef<THREE.Group>(null);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    if (active) startTimeRef.current = performance.now();
  }, [active, seq]);

  useFrame(({ clock }) => {
    if (!ballRef.current || !active) return;
    const t = clock.getElapsedTime();
    const elapsed = (performance.now() - startTimeRef.current) / 1000;
    const u = Math.min(1, elapsed / 0.85);
    // Arc from near pet bed cleanly onto wide-open center of cream rug (0.16, 0.92), well clear of Gromit & ALL tables!
    const bx = THREE.MathUtils.lerp(1.75, GROMIT_BALL_LAND[0] + Math.sin(t * 2.4) * 0.05, u);
    const bz = THREE.MathUtils.lerp(1.05, GROMIT_BALL_LAND[1] + Math.cos(t * 2.4) * 0.05, u);
    const by =
      u < 1
        ? 0.09 + Math.sin(u * Math.PI) * 0.68
        : 0.09 + Math.abs(Math.sin(t * 5.4)) * 0.34;
    ballRef.current.position.set(bx, by, bz);
    ballRef.current.rotation.set(t * 6.5, t * 4.5, 0);
  });

  return (
    <group ref={ballRef} visible={active}>
      <mesh castShadow>
        <sphereGeometry args={[0.072, 16, 14]} />
        <meshStandardMaterial color="#b7e84d" emissive="#82c91e" emissiveIntensity={0.25} roughness={0.68} />
      </mesh>
      <mesh rotation={[0.4, 0.2, 0]}>
        <torusGeometry args={[0.071, 0.007, 6, 20]} />
        <meshStandardMaterial color="#fff9eb" roughness={0.5} />
      </mesh>
    </group>
  );
};

/** 3D Floating Golden Music Notes around Gromit when listening to 《有何不可》 */
const MusicNotesFx: React.FC<{ active: boolean }> = ({ active }) => {
  const notesRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!notesRef.current) return;
    const t = clock.getElapsedTime();
    notesRef.current.children.forEach((child, i) => {
      const cyc = (t * 0.58 + i * 0.21) % 1;
      const ang = i * 1.25 + t * 0.9;
      const r = 0.18 + cyc * 0.24;
      child.position.set(Math.cos(ang) * r, 0.44 + cyc * 0.65, Math.sin(ang) * r);
      child.rotation.y = t * 1.8 + i;
      const sc = active ? Math.sin(cyc * Math.PI) * 1.05 : 0;
      child.scale.setScalar(Math.max(0.0001, sc));
    });
  });

  return (
    <group ref={notesRef} visible={active}>
      {Array.from({ length: 5 }, (_, i) => (
        <group key={i}>
          <mesh rotation={[0, 0, 0.3]}>
            <sphereGeometry args={[0.025, 10, 8]} />
            <meshStandardMaterial color="#ffe082" emissive="#fbbf24" emissiveIntensity={1.2} toneMapped={false} />
          </mesh>
          <mesh position={[0.018, 0.048, 0]}>
            <cylinderGeometry args={[0.005, 0.005, 0.095, 6]} />
            <meshStandardMaterial color="#ffe082" emissive="#fbbf24" emissiveIntensity={1.2} toneMapped={false} />
          </mesh>
          <mesh position={[0.036, 0.082, 0]} rotation={[0, 0, -0.55]}>
            <boxGeometry args={[0.038, 0.014, 0.008]} />
            <meshStandardMaterial color="#ffe082" emissive="#fbbf24" emissiveIntensity={1.2} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

interface GromitNavRoutine {
  mode: 'roam' | 'goto_bowl' | 'chase_ball' | 'goto_bed' | 'pause_action';
  waypoints: Vec2[];
  faceAngle: number;
  timer: number;
  speed: number;
}

/**
 * 格洛米 (Gromit) — Free-Roaming Interactive Q-Version Corgi!
 * - Anchored plush pet bed + ceramic "格洛米" bowl stay neatly at East Lounge [2.12, 0.92].
 * - Gromit himself hops off his cushion and trots freely across Floor 1 via 2D A* collision-free paths:
 *   rolls on the woven rug, trots over to greet the Storekeeper, patrols the CD wall, sniffs the coffee bar,
 *   sprints to his ceramic bowl when fed a biscuit, chases the tossed tennis ball onto the rug, and hops back to bed!
 */
export const GromitCorgi: React.FC = () => {
  const isPlaying = useNookStore((s) => s.isPlaying);
  const gromitHappyUntil = useNookStore((s) => s.gromitHappyUntil);
  const gromitAction = useNookStore((s) => s.gromitAction);
  const gromitActionUntil = useNookStore((s) => s.gromitActionUntil);
  const gromitActionSeq = useNookStore((s) => s.gromitActionSeq);
  const gromitSpeech = useNookStore((s) => s.gromitSpeech);
  const gromitPanelOpen = useNookStore((s) => s.gromitPanelOpen);
  const gromitFreeRoam = useNookStore((s) => s.gromitFreeRoam);
  const gromitCallHomeSeq = useNookStore((s) => s.gromitCallHomeSeq);
  const petGromit = useNookStore((s) => s.petGromit);
  const setGromitStatusText = useNookStore((s) => s.setGromitStatusText);

  const actorRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const [activeFx, setActiveFx] = useState<GromitActionType>('idle');
  const [customGromit, setCustomGromit] = useState<GromitManifest | null>(null);

  const posRef = useRef<Vec2>([...GROMIT_BED_POS]);
  const rotYRef = useRef<number>(-0.78);
  const isMovingRef = useRef(false);
  const actionRef = useRef<GromitActionType>('idle');
  const actionStartRef = useRef<number>(0);
  const roamStepRef = useRef<number>(0);

  const routineRef = useRef<GromitNavRoutine>({
    mode: 'roam',
    waypoints: [],
    faceAngle: -0.78,
    timer: 4.5, // Cozy short nap in bed on load, then hops out to explore!
    speed: 1.35,
  });

  useEffect(() => {
    let active = true;
    fetch('/models/manifest.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: GromitManifest | null) => {
        if (active && data?.gromitModel) setCustomGromit(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // React immediately to interactive buttons (pet / treat / play / sing)!
  const lastActionSeqRef = useRef(0);
  useEffect(() => {
    if (gromitActionSeq === 0 || gromitActionSeq === lastActionSeqRef.current) return;
    lastActionSeqRef.current = gromitActionSeq;
    actionStartRef.current = performance.now();
    setActiveFx(gromitAction);

    if (gromitAction === 'treat') {
      routineRef.current = {
        mode: 'goto_bowl',
        waypoints: findGromitFloor1Path(posRef.current, GROMIT_BOWL_STAND),
        faceAngle: Math.atan2(
          GROMIT_BOWL_WORLD[0] - GROMIT_BOWL_STAND[0],
          GROMIT_BOWL_WORLD[1] - GROMIT_BOWL_STAND[1]
        ),
        timer: 4.2,
        speed: 1.75,
      };
      setGromitStatusText('冲向陶瓷狗盆干饭啦 🦴');
    } else if (gromitAction === 'play') {
      routineRef.current = {
        mode: 'chase_ball',
        waypoints: findGromitFloor1Path(posRef.current, GROMIT_RUG_SPOT),
        faceAngle: Math.atan2(
          GROMIT_BALL_LAND[0] - GROMIT_RUG_SPOT[0],
          GROMIT_BALL_LAND[1] - GROMIT_RUG_SPOT[1]
        ),
        timer: 4.4,
        speed: 1.95,
      };
      setGromitStatusText('满屋冲刺去暖毯接弹球 🎾');
    } else if (gromitAction === 'pet' || gromitAction === 'sing') {
      routineRef.current = {
        mode: 'pause_action',
        waypoints: [],
        faceAngle: rotYRef.current,
        timer: 4.5,
        speed: 1.35,
      };
      setGromitStatusText(
        gromitAction === 'sing' ? '跟着《有何不可》摇摆打节拍 🎵' : '享受摸摸头，尾巴摇成小风扇 ♥'
      );
    }

    const id = window.setTimeout(
      () => setActiveFx('idle'),
      Math.max(800, gromitActionUntil - Date.now())
    );
    return () => window.clearTimeout(id);
  }, [gromitAction, gromitActionSeq, gromitActionUntil, setGromitStatusText]);

  // React to "喊回窝里" button!
  const lastCallHomeRef = useRef(0);
  useEffect(() => {
    if (gromitCallHomeSeq === 0 || gromitCallHomeSeq === lastCallHomeRef.current) return;
    lastCallHomeRef.current = gromitCallHomeSeq;
    routineRef.current = {
      mode: 'goto_bed',
      waypoints: findGromitFloor1Path(posRef.current, GROMIT_BED_POS),
      faceAngle: -0.78,
      timer: 8.0,
      speed: 1.7,
    };
  }, [gromitCallHomeSeq]);

  const bowlTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#5c8274';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#fff6e4';
    ctx.font = '700 26px "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GROMIT · 格洛米', 128, 42);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => () => bowlTex.dispose(), [bowlTex]);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();
    const now = Date.now();
    const currentAct: GromitActionType = now < gromitActionUntil ? gromitAction : 'idle';
    actionRef.current = currentAct;

    const r = routineRef.current;
    let moving = false;

    // ==================== A* WAYPOINT TROTTING ====================
    if (r.waypoints.length > 0) {
      const target = r.waypoints[0];
      const dx = target[0] - posRef.current[0];
      const dz = target[1] - posRef.current[1];
      const dist = Math.hypot(dx, dz);

      if (dist < 0.07) {
        posRef.current = [target[0], target[1]];
        r.waypoints.shift();
      } else {
        moving = true;
        const step = Math.min(dist, r.speed * delta);
        const nextPos: Vec2 = [
          posRef.current[0] + (dx / dist) * step,
          posRef.current[1] + (dz / dist) * step,
        ];
        // Allow stepping out of / into pet bed ONLY when starting near bed or heading to bed!
        const nearBed =
          Math.hypot(posRef.current[0] - GROMIT_BED_POS[0], posRef.current[1] - GROMIT_BED_POS[1]) < 0.75;
        const allowBed = r.mode === 'goto_bed' || nearBed;
        posRef.current = resolveGromitCollisions(nextPos, allowBed, [
          keeperMotionRef.position.x,
          keeperMotionRef.position.z,
        ]);
        const desiredAngle = Math.atan2(dx, dz);
        let diff = desiredAngle - rotYRef.current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        rotYRef.current += diff * Math.min(1, delta * 10.5);
      }
    } else {
      // Turn smoothly to target facing angle once arrived
      let diff = r.faceAngle - rotYRef.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      rotYRef.current += diff * Math.min(1, delta * 7.5);

      if (r.mode === 'goto_bed' && Math.hypot(posRef.current[0] - GROMIT_BED_POS[0], posRef.current[1] - GROMIT_BED_POS[1]) < 0.25) {
        setGromitStatusText('乖乖窝在宠物垫上打盹 💤');
        r.mode = 'roam';
        r.timer = 6.5;
      }

      // Autonomous Floor 1 free-roam schedule when enabled & idle!
      if (gromitFreeRoam && currentAct === 'idle') {
        r.timer -= delta;
        if (r.timer <= 0) {
          roamStepRef.current = (roamStepRef.current + 1) % 6;
          const stepIdx = roamStepRef.current;

          if (stepIdx === 0) {
            // Sprint happily onto the open woven rug!
            r.mode = 'roam';
            r.speed = 1.45;
            r.waypoints = findGromitFloor1Path(posRef.current, GROMIT_RUG_SPOT);
            r.faceAngle = -0.35;
            r.timer = 6.2;
            setGromitStatusText('在书店暖毯中央蹦蹦跳跳巡逻 🐾');
          } else if (stepIdx === 1) {
            // Trot over to greet our Storekeeper (keeping a polite 0.92m collision-free distance!)
            const kp = keeperMotionRef.position;
            const dx = posRef.current[0] - kp.x;
            const dz = posRef.current[1] - kp.z;
            const d = Math.max(0.01, Math.hypot(dx, dz));
            const rawSpot: Vec2 = [kp.x + (dx / d) * 0.92, kp.z + (dz / d) * 0.92];
            const safeSpot = snapGromitWalkable(rawSpot);
            r.mode = 'roam';
            r.speed = 1.55;
            r.waypoints = findGromitFloor1Path(posRef.current, safeSpot);
            r.faceAngle = Math.atan2(kp.x - safeSpot[0], kp.z - safeSpot[1]);
            r.timer = 5.8;
            setGromitStatusText('屁颠屁颠跟着小店长逛书店～');
          } else if (stepIdx === 2) {
            // Patrol in front of Xu Song's CD Wall!
            r.mode = 'roam';
            r.speed = 1.38;
            r.waypoints = findGromitFloor1Path(posRef.current, GROMIT_CD_SPOT);
            r.faceAngle = Math.PI;
            r.timer = 5.2;
            setGromitStatusText('跑到 CD 专柜前欣赏许嵩专辑 💿');
          } else if (stepIdx === 3) {
            // Trot over to the specialty coffee bar sniffing for snacks!
            r.mode = 'roam';
            r.speed = 1.42;
            r.waypoints = findGromitFloor1Path(posRef.current, GROMIT_COFFEE_SPOT);
            r.faceAngle = -Math.PI / 2;
            r.timer = 5.5;
            setGromitStatusText('溜达到咖啡吧台边眼巴巴等点心 ☕');
          } else if (stepIdx === 4) {
            // Peek out the front entrance window!
            r.mode = 'roam';
            r.speed = 1.35;
            r.waypoints = findGromitFloor1Path(posRef.current, GROMIT_WINDOW_SPOT);
            r.faceAngle = 0;
            r.timer = 5.0;
            setGromitStatusText('在落地窗前看街角风景等客人 🌃');
          } else {
            // Hop back onto his plush pet bed for a cozy rest!
            r.mode = 'goto_bed';
            r.speed = 1.48;
            r.waypoints = findGromitFloor1Path(posRef.current, GROMIT_BED_POS);
            r.faceAngle = -0.78;
            r.timer = 7.5;
            setGromitStatusText('溜达累啦，蹦回宠物窝小憩一会儿 🛏️');
          }
        }
      }
    }

    isMovingRef.current = moving;

    // Smooth ground height: on plush cushion inside bed (y=0.08), cute mini-hop over bolster rim, flat on rug/floor (y=0.0)!
    const distBed = Math.hypot(posRef.current[0] - GROMIT_BED_POS[0], posRef.current[1] - GROMIT_BED_POS[1]);
    const cushionY = distBed < 0.36 ? 0.08 : distBed > 0.54 ? 0.0 : THREE.MathUtils.lerp(0.08, 0.0, (distBed - 0.36) / 0.18);
    const rimHop = distBed > 0.30 && distBed < 0.56 && moving ? Math.sin(((distBed - 0.30) / 0.26) * Math.PI) * 0.11 : 0;

    if (actorRef.current) {
      actorRef.current.position.set(posRef.current[0], cushionY + rimHop, posRef.current[1]);
      actorRef.current.rotation.y = rotYRef.current;
    }

    // Publish live world position for 'follow_gromit' camera!
    gromitMotionRef.position.set(posRef.current[0], 0.34 + cushionY, posRef.current[1]);
    gromitMotionRef.rotationY = rotYRef.current;

    // Expressive interactive body motions on top of skeletal animation!
    if (bodyRef.current) {
      const elapsed = (performance.now() - actionStartRef.current) / 1000;
      let bounce = 0;
      let targetRotX = 0;
      let targetRotY = 0;
      let targetRotZ = 0;

      if (!moving) {
        if (currentAct === 'pet') {
          bounce = Math.abs(Math.sin(t * 8.5)) * 0.085;
          targetRotZ = Math.sin(t * 6.5) * 0.14;
        } else if (currentAct === 'treat') {
          bounce = Math.abs(Math.sin(t * 11)) * 0.03;
          targetRotX = 0.2 + Math.sin(t * 14) * 0.09;
        } else if (currentAct === 'play') {
          // Arrived at the rug ball -> joyful 360° victory spin + bunny hops!
          const spinPhase = Math.min(1, Math.max(0, (elapsed - 0.5) / 1.05));
          bounce = Math.abs(Math.sin(t * 10.5)) * 0.125;
          targetRotY = spinPhase < 1 ? spinPhase * Math.PI * 2 : Math.sin(t * 5) * 0.25;
          targetRotZ = Math.sin(t * 8) * 0.1;
        } else if (currentAct === 'sing') {
          bounce = Math.abs(Math.sin(t * 4.2)) * 0.04;
          targetRotZ = Math.sin(t * 4.2) * 0.16;
        } else if (isPlaying && now >= gromitHappyUntil) {
          targetRotZ = Math.sin(t * 2.8) * 0.04;
        }
      }

      bodyRef.current.position.y = bounce;
      bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, targetRotX, 0.18);
      bodyRef.current.rotation.y =
        !moving && currentAct === 'play' && elapsed >= 0.5 && elapsed < 1.6
          ? targetRotY
          : THREE.MathUtils.lerp(bodyRef.current.rotation.y, targetRotY, 0.16);
      bodyRef.current.rotation.z = THREE.MathUtils.lerp(bodyRef.current.rotation.z, targetRotZ, 0.18);
    }
  });

  return (
    <group position={[0, 0.02, 0]}>
      {/* ==================== ANCHORED PLUSH PET BED & CERAMIC "格洛米" BOWL ==================== */}
      <group position={[GROMIT_BED_POS[0], 0, GROMIT_BED_POS[1]]} rotation={[0, -0.78, 0]}>
        <mesh position={[0, 0.055, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.48, 0.52, 0.1, 22]} />
          <meshStandardMaterial color="#c97b63" roughness={0.94} />
        </mesh>
        <mesh position={[0, 0.1, 0]} receiveShadow>
          <cylinderGeometry args={[0.38, 0.4, 0.05, 20]} />
          <meshStandardMaterial color="#f5e6cf" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.11, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.43, 0.075, 10, 24]} />
          <meshStandardMaterial color="#d48c74" roughness={0.94} />
        </mesh>

        {/* Ceramic Food Bowl seated cleanly ON TOP of the rug well clear of pet bed */}
        <group position={[0.5, 0.008, 0.52]}>
          <mesh position={[0, 0.008, 0]} receiveShadow>
            <cylinderGeometry args={[0.145, 0.15, 0.016, 22]} />
            <meshStandardMaterial color="#2f2a27" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.072, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.125, 0.142, 0.12, 24, 1, true]} />
            <meshStandardMaterial map={bowlTex} roughness={0.38} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.132, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.122, 0.013, 10, 24]} />
            <meshStandardMaterial color="#f5ecdc" roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.088, 0]}>
            <cylinderGeometry args={[0.112, 0.118, 0.03, 20]} />
            <meshStandardMaterial color="#6e472b" roughness={0.9} />
          </mesh>
          {[
            [-0.04, 0.106, -0.02],
            [0.035, 0.108, -0.03],
            [0.0, 0.112, 0.01],
            [-0.035, 0.105, 0.04],
            [0.045, 0.105, 0.035],
            [0.01, 0.108, -0.05],
          ].map(([kx, ky, kz], i) => (
            <mesh key={i} position={[kx, ky, kz]} castShadow>
              <sphereGeometry args={[0.02, 8, 8]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#7d4f2e' : '#5e3a20'} roughness={0.88} />
            </mesh>
          ))}
        </group>

        {/* Resting Yellow Tennis Ball beside bed (hidden while actively tossed onto rug!) */}
        {activeFx !== 'play' && (
          <mesh position={[-0.58, 0.062, 0.34]} castShadow>
            <sphereGeometry args={[0.055, 12, 12]} />
            <meshStandardMaterial color="#d9e858" roughness={0.85} />
          </mesh>
        )}
      </group>

      {/* World-Space Interactive Props (Golden Bone in Bowl & Tossed Bouncy Tennis Ball on Rug!) */}
      <BowlBoneBiscuitFx active={activeFx === 'treat'} seq={gromitActionSeq} />
      <RugFetchBallFx active={activeFx === 'play'} seq={gromitActionSeq} />

      {/* ==================== FREE-ROAMING GROMIT CORGI ACTOR ==================== */}
      <group
        ref={actorRef}
        position={[GROMIT_BED_POS[0], 0.08, GROMIT_BED_POS[1]]}
        rotation={[0, -0.78, 0]}
        onClick={(e) => {
          if (e.delta > 6 || useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          petGromit();
        }}
        onPointerOver={(e) => {
          if (useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        {(hovered || gromitPanelOpen) && (
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.3, 0.36, 28]} />
            <meshBasicMaterial color="#fcd38a" transparent opacity={0.62} side={THREE.DoubleSide} />
          </mesh>
        )}

        <HeartBurstParticles active={activeFx === 'pet'} />
        <TreatStarsFx active={activeFx === 'treat'} />
        <MusicNotesFx active={activeFx === 'sing'} />

        <group ref={bodyRef}>
          {customGromit?.gromitModel ? (
            <GromitGlbErrorBoundary fallback={null}>
              <Suspense fallback={null}>
                <CustomGlbGromitMesh
                  url={customGromit.gromitModel}
                  scaleMult={customGromit.gromitScale ?? 1.05}
                  yOffset={customGromit.gromitYOffset ?? 0.035}
                  rotY={customGromit.gromitRotationY ?? 0}
                  isMovingRef={isMovingRef}
                  actionRef={actionRef}
                  isPlaying={isPlaying}
                />
              </Suspense>
            </GromitGlbErrorBoundary>
          ) : (
            <mesh position={[0, 0.22, 0]} castShadow>
              <sphereGeometry args={[0.18, 16, 14]} />
              <meshStandardMaterial color="#d98a45" roughness={0.85} />
            </mesh>
          )}

          {activeFx !== 'idle' && (
            <Html position={[0, 0.84, 0.08]} center style={{ pointerEvents: 'none' }}>
              <div className="px-3 py-1 rounded-full bg-[#101829]/92 border border-amber-300/55 text-amber-50 text-[11px] whitespace-nowrap shadow-xl backdrop-blur-md">
                🐾 格洛米：{gromitSpeech}
              </div>
            </Html>
          )}
        </group>
      </group>
    </group>
  );
};
