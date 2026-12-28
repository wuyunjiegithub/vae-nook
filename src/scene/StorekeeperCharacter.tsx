import React, { Component, ReactNode, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { useFrame } from '@react-three/fiber';
import { Html, useAnimations, useGLTF } from '@react-three/drei';
import { ALBUM_MAP } from '../data/albums';
import { SONGS, SONG_MAP } from '../data/songs';
import { useNookStore } from '../store/useNookStore';
import { KeeperState } from '../types/archive';
import { getCoverTexture, resolveSongCover } from '../utils/coverArt';
import {
  findSafeFloor1Path,
  snapToWalkable,
  STATION_BOOKS,
  STATION_COFFEE,
  STATION_GROMIT,
  STATION_PLAYER,
  STATION_START,
  STATION_WINDOW,
  Vec2,
} from './floor1Nav';
import { keeperMotionRef } from './keeperMotionRef';

/**
 * Autonomous Q-Version Literary Storekeeper (《深夜书店》小店长)
 * - Zero WASD required: 100% autonomous 2D A* obstacle-avoidance Floor 1 choreography & cozy idle life.
 */

const PLAYER_STATION: Vec2 = STATION_PLAYER;
const COFFEE_STATION: Vec2 = STATION_COFFEE;
const BOOKS_STATION: Vec2 = STATION_BOOKS;
const GROMIT_STATION: Vec2 = STATION_GROMIT;
const WINDOW_STATION: Vec2 = STATION_WINDOW;

/** Computes exact walkable North CD Wall pickup point aligned to the chosen album or single slot! */
function getCdPickupStation(songId: string): Vec2 {
  const song = SONG_MAP[songId];
  if (!song) return snapToWalkable([0.4, -2.72]);
  if (song.albumId && ALBUM_MAP[song.albumId]) {
    const col = ALBUM_MAP[song.albumId].shelfCol;
    const worldX = 0.4 + (-2.1 + col * 1.05);
    return snapToWalkable([THREE.MathUtils.clamp(worldX, -1.75, 2.55), -2.72]);
  }
  const wanted = [
    '深夜书店',
    '七号公园',
    '我乐意',
    '断桥残雪',
    '玫瑰花的葬礼',
    '素颜',
    '半城烟沙',
    '天龙八部之宿敌',
    '千古',
    '江湖',
    '雨幕',
    '曼陀山庄',
  ];
  const idx = wanted.indexOf(song.title);
  if (idx >= 0) {
    const worldX = 0.4 + (-2.62 + idx * 0.476);
    return snapToWalkable([THREE.MathUtils.clamp(worldX, -2.1, 2.75), -2.72]);
  }
  return snapToWalkable([3.12, -2.42]);
}

/** Builds a 100% collision-free A* path around every Floor 1 table, chair, counter, sofa, and Gromit's bed */
function buildSafeWaypoints(from: Vec2, to: Vec2): Vec2[] {
  return findSafeFloor1Path(from, to);
}

interface ActiveRoutine {
  kind: 'fetch_cd' | 'brew_coffee' | 'idle';
  songId?: string;
  phase:
    | 'walk_to_cd'
    | 'pick_cd'
    | 'carry_to_player'
    | 'load_cd'
    | 'walk_to_coffee'
    | 'brew'
    | 'walk_idle'
    | 'linger';
  waypoints: Vec2[];
  faceAngle: number;
  timer: number;
  idleType?: KeeperState;
}

interface CustomModelManifest {
  storekeeperModel: string | null;
  storekeeperScale?: number;
  storekeeperYOffset?: number;
  storekeeperRotationY?: number;
  scale?: number;
  yOffset?: number;
}

class GlbErrorBoundary extends Component<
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

/** Auto-normalized optional external sculpted .glb character model (target height ~1.28m grounded cleanly!) */
const CustomGlbStorekeeperMesh: React.FC<{
  url: string;
  scale: number;
  yOffset: number;
  rotY: number;
  isWalkingRef: React.MutableRefObject<boolean>;
  isCarryingRef: React.MutableRefObject<boolean>;
}> = ({ url, scale, yOffset, rotY, isWalkingRef, isCarryingRef }) => {
  const groupRef = useRef<THREE.Group>(null);
  const gltf = useGLTF(url);
  const { actions, names } = useAnimations(gltf.animations, groupRef);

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
    const height = Math.max(size.y, 0.01);
    const s = (1.28 / height) * scale;
    return {
      clonedScene: clone,
      normScale: s,
      centerOffset: new THREE.Vector3(-center.x * s, -box.min.y * s + yOffset, -center.z * s),
    };
  }, [gltf.scene, scale, yOffset]);

  const activeClipRef = useRef<string | null>(null);

  useFrame(() => {
    if (names.length === 0) return;
    const carryClip = names.find((n) => /carry|hold/i.test(n));
    const walkClip = names.find((n) => /walk|run|move/i.test(n));
    const idleClip = names.find((n) => /idle|stand|breath/i.test(n)) ?? names[0];
    const targetName =
      isCarryingRef.current && carryClip
        ? carryClip
        : isWalkingRef.current && walkClip
          ? walkClip
          : idleClip;

    if (targetName !== activeClipRef.current) {
      const prev = activeClipRef.current ? actions[activeClipRef.current] : null;
      const next = actions[targetName];
      if (prev && prev !== next) {
        prev.fadeOut(0.18);
      }
      if (next) {
        next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(0.18).play();
      }
      activeClipRef.current = targetName;
    }

    const currentAct = actions[targetName];
    if (currentAct) {
      currentAct.timeScale = targetName === carryClip && !isWalkingRef.current ? 0.15 : 1.0;
    }
  });

  return (
    <group ref={groupRef} rotation={[0, rotY, 0]}>
      <primitive object={clonedScene} position={centerOffset} scale={normScale} />
    </group>
  );
};

export const StorekeeperCharacter: React.FC = () => {
  const currentSongId = useNookStore((s) => s.currentSongId);
  const isPlaying = useNookStore((s) => s.isPlaying);
  const keeperOrderSeq = useNookStore((s) => s.keeperOrderSeq);
  const keeperOrderSongId = useNookStore((s) => s.keeperOrderSongId);
  const keeperCoffeeSeq = useNookStore((s) => s.keeperCoffeeSeq);
  const keeperWaveUntil = useNookStore((s) => s.keeperWaveUntil);
  const keeperMessage = useNookStore((s) => s.keeperMessage);

  const finishKeeperLoadDisc = useNookStore((s) => s.finishKeeperLoadDisc);
  const setKeeperVisualStatus = useNookStore((s) => s.setKeeperVisualStatus);
  const waveAtKeeper = useNookStore((s) => s.waveAtKeeper);

  const rootRef = useRef<THREE.Group>(null);
  const bodyBounceRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const eyesRef = useRef<THREE.Group>(null);

  const [hovered, setHovered] = useState(false);
  const [holdingSongId, setHoldingSongId] = useState<string | null>(null);
  const [showSpeech, setShowSpeech] = useState(false);
  const [customModel, setCustomModel] = useState<CustomModelManifest | null>(null);
  const isWalkingRef = useRef(false);
  const isCarryingRef = useRef(false);

  // Check optional public/models/manifest.json once on mount (HTTP 200, zero 404 console noise!)
  useEffect(() => {
    let active = true;
    fetch('/models/manifest.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: CustomModelManifest | null) => {
        if (active && data?.storekeeperModel) setCustomModel(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const posRef = useRef<Vec2>([...STATION_START]);
  const rotYRef = useRef<number>(Math.PI / 2);
  const walkCycleRef = useRef<number>(0);
  const idleCounterRef = useRef<number>(0);
  const speechHideTimerRef = useRef<number | null>(null);

  const scheduleHideSpeech = (delayMs: number) => {
    if (speechHideTimerRef.current !== null) {
      window.clearTimeout(speechHideTimerRef.current);
    }
    speechHideTimerRef.current = window.setTimeout(() => {
      setShowSpeech(false);
      speechHideTimerRef.current = null;
    }, delayMs);
  };

  useEffect(() => {
    return () => {
      if (speechHideTimerRef.current !== null) {
        window.clearTimeout(speechHideTimerRef.current);
      }
    };
  }, []);

  // Show timed greeting bubble when user clicks the Storekeeper
  useEffect(() => {
    if (keeperWaveUntil <= Date.now()) return;
    setShowSpeech(true);
    scheduleHideSpeech(Math.max(800, keeperWaveUntil - Date.now()));
  }, [keeperWaveUntil]);

  const routineRef = useRef<ActiveRoutine>({
    kind: 'idle',
    phase: 'linger',
    waypoints: [],
    faceAngle: Math.PI / 2,
    timer: 5.5,
    idleType: 'idle_listen',
  });

  // React to new song selection -> start Fetch -> Pick -> Carry -> Load CD choreography!
  const lastOrderSeqRef = useRef(0);
  useEffect(() => {
    if (keeperOrderSeq === 0 || keeperOrderSeq === lastOrderSeqRef.current || !keeperOrderSongId) return;
    lastOrderSeqRef.current = keeperOrderSeq;
    const pickupPt = getCdPickupStation(keeperOrderSongId);
    setHoldingSongId(null);
    if (speechHideTimerRef.current !== null) {
      window.clearTimeout(speechHideTimerRef.current);
      speechHideTimerRef.current = null;
    }
    setShowSpeech(true);
    routineRef.current = {
      kind: 'fetch_cd',
      songId: keeperOrderSongId,
      phase: 'walk_to_cd',
      waypoints: buildSafeWaypoints(posRef.current, pickupPt),
      faceAngle: Math.PI, // face North toward CD Wall
      timer: 0,
    };
  }, [keeperOrderSeq, keeperOrderSongId]);

  // React to coffee machine click -> trot to coffee bar & brew!
  const lastCoffeeSeqRef = useRef(0);
  useEffect(() => {
    if (keeperCoffeeSeq === 0 || keeperCoffeeSeq === lastCoffeeSeqRef.current) return;
    lastCoffeeSeqRef.current = keeperCoffeeSeq;
    // Don't interrupt an active CD delivery
    if (routineRef.current.kind === 'fetch_cd') return;
    setHoldingSongId(null);
    if (speechHideTimerRef.current !== null) {
      window.clearTimeout(speechHideTimerRef.current);
      speechHideTimerRef.current = null;
    }
    setShowSpeech(true);
    setKeeperVisualStatus('brewing_coffee', '去吧台冲一杯香醇的深夜拿铁 ☕');
    routineRef.current = {
      kind: 'brew_coffee',
      phase: 'walk_to_coffee',
      waypoints: buildSafeWaypoints(posRef.current, COFFEE_STATION),
      faceAngle: -Math.PI / 2, // face West toward espresso machine
      timer: 0,
    };
  }, [keeperCoffeeSeq, setKeeperVisualStatus]);

  // Held 3D CD cover texture (strictly obeys album cover inheritance!)
  const heldCoverTex = useMemo(() => {
    if (!holdingSongId) return null;
    const s = SONG_MAP[holdingSongId] ?? SONGS[0];
    return getCoverTexture(resolveSongCover(s));
  }, [holdingSongId]);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();
    const r = routineRef.current;

    let isWalking = false;
    let speed = r.kind === 'fetch_cd' ? 2.85 : r.kind === 'brew_coffee' ? 2.2 : 1.35;

    // ==================== WAYPOINT MOVEMENT ====================
    if (r.waypoints.length > 0) {
      const target = r.waypoints[0];
      const dx = target[0] - posRef.current[0];
      const dz = target[1] - posRef.current[1];
      const dist = Math.hypot(dx, dz);

      if (dist < 0.08) {
        posRef.current = [target[0], target[1]];
        r.waypoints.shift();
      } else {
        isWalking = true;
        const step = Math.min(dist, speed * delta);
        posRef.current = [
          posRef.current[0] + (dx / dist) * step,
          posRef.current[1] + (dz / dist) * step,
        ];
        const desiredAngle = Math.atan2(dx, dz);
        // Smooth shortest-arc yaw rotation
        let diff = desiredAngle - rotYRef.current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        rotYRef.current += diff * Math.min(1, delta * 9.5);
      }
    } else {
      // Smoothly turn to target facing angle once arrived
      let diff = r.faceAngle - rotYRef.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      rotYRef.current += diff * Math.min(1, delta * 7.5);
    }

    // ==================== STATE MACHINE TRANSITIONS ====================
    if (!isWalking) {
      if (r.kind === 'fetch_cd' && r.songId) {
        const song = SONG_MAP[r.songId];
        if (r.phase === 'walk_to_cd') {
          r.phase = 'pick_cd';
          r.timer = 0.55;
          setKeeperVisualStatus('picking_cd', `取下《${song?.title ?? ''}》实体唱片…`);
        } else if (r.phase === 'pick_cd') {
          r.timer -= delta;
          if (r.timer <= 0) {
            setHoldingSongId(r.songId);
            r.phase = 'carry_to_player';
            r.waypoints = buildSafeWaypoints(posRef.current, PLAYER_STATION);
            r.faceAngle = Math.PI / 2; // face East toward Hi-Fi turntable
            setKeeperVisualStatus('carrying_cd', `端着《${song?.title ?? ''}》走向唱机…`);
          }
        } else if (r.phase === 'carry_to_player') {
          r.phase = 'load_cd';
          r.timer = 0.58;
          setKeeperVisualStatus('loading_cd', `放入光盘，开启《${song?.title ?? ''}》 ♪`);
        } else if (r.phase === 'load_cd') {
          r.timer -= delta;
          if (r.timer <= 0) {
            setHoldingSongId(null);
            finishKeeperLoadDisc(r.songId);
            r.kind = 'idle';
            r.phase = 'linger';
            r.idleType = 'idle_listen';
            r.faceAngle = Math.PI / 2;
            r.timer = 11.0;
            scheduleHideSpeech(3200);
          }
        }
      } else if (r.kind === 'brew_coffee') {
        if (r.phase === 'walk_to_coffee') {
          r.phase = 'brew';
          r.timer = 3.8;
          setKeeperVisualStatus('brewing_coffee', '正在萃取浓香浓缩与细腻奶泡 ☕');
        } else if (r.phase === 'brew') {
          r.timer -= delta;
          if (r.timer <= 0) {
            r.kind = 'idle';
            r.phase = 'linger';
            r.idleType = 'idle_coffee';
            r.timer = 5.5;
            setShowSpeech(false);
          }
        }
      } else if (r.kind === 'idle') {
        if (r.phase === 'walk_idle') {
          r.phase = 'linger';
          r.timer = 8.5 + Math.random() * 4.5;
        } else {
          r.timer -= delta;
          if (r.timer <= 0) {
            // Pick next autonomous bookstore stroll activity!
            const activities: {
              state: KeeperState;
              pos: Vec2;
              face: number;
              msg: string;
            }[] = [
              {
                state: 'idle_listen',
                pos: PLAYER_STATION,
                face: Math.PI / 2,
                msg: isPlaying
                  ? `在唱机旁聆听《${SONG_MAP[currentSongId]?.title ?? '深夜书店'}》 ♪`
                  : '擦拭 Hi-Fi 唱机与黑胶唱针',
              },
              {
                state: 'idle_gromit',
                pos: GROMIT_STATION,
                face: Math.atan2(2.12 - GROMIT_STATION[0], 0.92 - GROMIT_STATION[1]),
                msg: '蹲下来陪格洛米小柯基聊会儿天 🐾',
              },
              {
                state: 'idle_books',
                pos: BOOKS_STATION,
                face: Math.atan2(-1.15 - BOOKS_STATION[0], -0.35 - BOOKS_STATION[1]),
                msg: '整理中岛台上的深夜推荐书单 📖',
              },
              {
                state: 'idle_coffee',
                pos: COFFEE_STATION,
                face: -Math.PI / 2,
                msg: '在吧台温热陶瓷咖啡杯 ☕',
              },
              {
                state: 'idle_window',
                pos: WINDOW_STATION,
                face: 0,
                msg: '站在落地窗前看一看街角夜色 🌃',
              },
            ];
            idleCounterRef.current = (idleCounterRef.current + 1) % activities.length;
            const pick = activities[idleCounterRef.current];
            setKeeperVisualStatus(pick.state, pick.msg);
            r.phase = 'walk_idle';
            r.idleType = pick.state;
            r.waypoints = buildSafeWaypoints(posRef.current, pick.pos);
            r.faceAngle = pick.face;
          }
        }
      }
    }

    // ==================== APPLY TRANSFORM & SHARED FOLLOW-CAM REF ====================
    if (rootRef.current) {
      rootRef.current.position.set(posRef.current[0], 0.32, posRef.current[1]);
      rootRef.current.rotation.y = rotYRef.current;
    }
    keeperMotionRef.position.set(posRef.current[0], 0.32, posRef.current[1]);
    keeperMotionRef.rotationY = rotYRef.current;

    // ==================== EXPRESSIVE CHIBI LIMB & HEAD ANIMATION ====================
    const waving = Date.now() < keeperWaveUntil;
    const carrying = Boolean(holdingSongId);
    isWalkingRef.current = isWalking;
    isCarryingRef.current = carrying || r.phase === 'pick_cd' || r.phase === 'load_cd';

    if (isWalking) {
      walkCycleRef.current += delta * (r.kind === 'fetch_cd' ? 11.5 : 8.2);
    }
    const w = walkCycleRef.current;

    // Gentle bounce while walking or rhythmic sway while listening to music!
    if (bodyBounceRef.current) {
      const usingGlb = Boolean(customModel?.storekeeperModel);
      const bounce = isWalking
        ? Math.abs(Math.sin(w)) * (usingGlb ? 0.012 : 0.048)
        : isPlaying
          ? Math.abs(Math.sin(t * 2.8)) * (usingGlb ? 0.012 : 0.018)
          : usingGlb
            ? 0
            : Math.sin(t * 2.1) * 0.008;
      bodyBounceRef.current.position.y = bounce;
      bodyBounceRef.current.rotation.z =
        !isWalking && isPlaying ? Math.sin(t * 2.8) * (usingGlb ? 0.032 : 0.045) : 0;
    }

    // Legs stride
    if (leftLegRef.current && rightLegRef.current) {
      const stride = isWalking ? Math.sin(w) * 0.58 : 0;
      leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, stride, 0.22);
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, -stride, 0.22);
    }

    // Arms gestures: carrying CD / picking CD / loading CD / waving / brewing / walking
    if (leftArmRef.current && rightArmRef.current) {
      let targetLX = 0;
      let targetRX = 0;
      let targetLY = 0;
      let targetRY = 0;
      let targetRZ = -0.14;
      let targetLZ = 0.14;

      if (waving) {
        targetRX = -2.35;
        targetRZ = -0.35 + Math.sin(t * 12) * 0.32;
      } else if (r.phase === 'pick_cd') {
        targetLX = -1.65;
        targetRX = -1.65;
        targetLY = 0.12;
        targetRY = -0.12;
      } else if (carrying || r.phase === 'load_cd') {
        targetLX = -1.35;
        targetRX = -1.35;
        targetLY = 0.22;
        targetRY = -0.22;
        targetLZ = 0.04;
        targetRZ = -0.04;
      } else if (r.phase === 'brew' || r.idleType === 'idle_coffee') {
        targetRX = -0.78 + Math.sin(t * 4.5) * 0.14;
        targetLX = -0.52;
      } else if (isWalking) {
        targetLX = -Math.sin(w) * 0.52;
        targetRX = Math.sin(w) * 0.52;
      } else if (isPlaying) {
        targetLX = -0.2 + Math.sin(t * 2.8) * 0.1;
        targetRX = -0.2 - Math.sin(t * 2.8) * 0.1;
      }

      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, targetLX, 0.2);
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, targetRX, 0.2);
      leftArmRef.current.rotation.y = THREE.MathUtils.lerp(leftArmRef.current.rotation.y, targetLY, 0.2);
      rightArmRef.current.rotation.y = THREE.MathUtils.lerp(rightArmRef.current.rotation.y, targetRY, 0.2);
      leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, targetLZ, 0.2);
      rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, targetRZ, 0.2);
    }

    // Head bob & curious tilt
    if (headRef.current) {
      const targetPitch =
        r.phase === 'pick_cd'
          ? -0.22
          : r.phase === 'load_cd' || r.idleType === 'idle_gromit'
            ? 0.24
            : isPlaying && !isWalking
              ? Math.sin(t * 2.8) * 0.08
              : 0;
      const targetTilt =
        waving ? 0.14 : isPlaying && !isWalking ? Math.cos(t * 1.4) * 0.07 : 0;
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, targetPitch, 0.14);
      headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, targetTilt, 0.14);
    }

    // Natural cute eye blinking every ~3.8s
    if (eyesRef.current) {
      const blinkCycle = t % 3.8;
      const isBlinking = blinkCycle > 3.66;
      eyesRef.current.scale.y = isBlinking ? 0.15 : 1;
    }
  });

  const skin = '#fce2ca';
  const hairMain = '#2c201a'; // Xu Song's signature dark espresso-chestnut layered hair
  const hairHighlight = '#3d2c23';
  const cardiganCream = '#f4ebd9'; // Inspired by Xu Song's 2026 《安泊猜想》 attic study knit cardigan!
  const cardiganTrim = '#3d2b22';
  const shirtCollar = '#c78c52'; // Warm vintage plaid accent collar peeking under the knit V-neck
  const pantsColor = '#2e2b2c';
  const shoeColor = '#2c221d';
  const frameBlack = '#181515'; // Xu Song's iconic black rectangular-rounded literary glasses!

  return (
    <group
      ref={rootRef}
      position={[STATION_START[0], 0.32, STATION_START[1]]}
      onClick={(e) => {
        e.stopPropagation();
        waveAtKeeper();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      <group ref={bodyBounceRef}>
        {customModel?.storekeeperModel ? (
          <GlbErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <CustomGlbStorekeeperMesh
                url={customModel.storekeeperModel}
                scale={customModel.storekeeperScale ?? customModel.scale ?? 1.0}
                yOffset={customModel.storekeeperYOffset ?? customModel.yOffset ?? 0}
                rotY={customModel.storekeeperRotationY ?? 0}
                isWalkingRef={isWalkingRef}
                isCarryingRef={isCarryingRef}
              />
            </Suspense>
          </GlbErrorBoundary>
        ) : (
          <>
        {/* ==================== LEGS & VINTAGE DARK LEATHER BOOTS ==================== */}
        <group ref={leftLegRef} position={[-0.082, 0.34, 0]}>
          <mesh position={[0, -0.14, 0]} castShadow>
            <capsuleGeometry args={[0.052, 0.18, 6, 12]} />
            <meshStandardMaterial color={pantsColor} roughness={0.85} />
          </mesh>
          <mesh position={[0, -0.29, 0.032]} castShadow>
            <boxGeometry args={[0.105, 0.078, 0.175]} />
            <meshStandardMaterial color={shoeColor} roughness={0.55} />
          </mesh>
        </group>
        <group ref={rightLegRef} position={[0.082, 0.34, 0]}>
          <mesh position={[0, -0.14, 0]} castShadow>
            <capsuleGeometry args={[0.052, 0.18, 6, 12]} />
            <meshStandardMaterial color={pantsColor} roughness={0.85} />
          </mesh>
          <mesh position={[0, -0.29, 0.032]} castShadow>
            <boxGeometry args={[0.105, 0.078, 0.175]} />
            <meshStandardMaterial color={shoeColor} roughness={0.55} />
          </mesh>
        </group>

        {/* ==================== Q-VERSION XU SONG OUTFIT: CREAM KNIT CARDIGAN + PLAID COLLAR + MUSIC PIN ==================== */}
        <group position={[0, 0.58, 0]}>
          {/* Cream-Ivory Cable-Knit Cardigan Torso */}
          <mesh castShadow receiveShadow>
            <capsuleGeometry args={[0.162, 0.23, 8, 16]} />
            <meshStandardMaterial color={cardiganCream} roughness={0.9} />
          </mesh>
          {/* Warm Retro Plaid Shirt Collar & V-Neck Inset */}
          <mesh position={[0, 0.215, 0.015]} castShadow>
            <cylinderGeometry args={[0.082, 0.104, 0.085, 14]} />
            <meshStandardMaterial color={shirtCollar} roughness={0.86} />
          </mesh>
          {/* Inner Shirt Front V-Inset */}
          <mesh position={[0, 0.105, 0.146]} rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[0.075, 0.16, 4]} />
            <meshStandardMaterial color="#d8a96e" roughness={0.88} />
          </mesh>
          {/* Dark Espresso Knit Cardigan Placket Trim & 3 Tiny Wooden Buttons */}
          <mesh position={[0, -0.055, 0.158]}>
            <boxGeometry args={[0.032, 0.28, 0.016]} />
            <meshStandardMaterial color={cardiganTrim} roughness={0.85} />
          </mesh>
          {[0.03, -0.045, -0.12].map((by, i) => (
            <mesh key={i} position={[0, by, 0.168]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 0.008, 10]} />
              <meshStandardMaterial color="#9c6a3e" roughness={0.6} />
            </mesh>
          ))}
          {/* Subtle Gold Music-Note / Vae Lapel Pin on Left Chest */}
          <mesh position={[-0.082, 0.075, 0.155]}>
            <sphereGeometry args={[0.016, 8, 8]} />
            <meshStandardMaterial color="#e0b865" metalness={0.85} roughness={0.22} />
          </mesh>
          {/* Cardigan Pocket & Tiny Fountain Pen */}
          <mesh position={[0.078, -0.085, 0.152]}>
            <boxGeometry args={[0.075, 0.068, 0.014]} />
            <meshStandardMaterial color="#e6dac4" roughness={0.92} />
          </mesh>
          <mesh position={[0.088, -0.038, 0.158]} rotation={[0, 0, -0.15]}>
            <cylinderGeometry args={[0.007, 0.007, 0.068, 6]} />
            <meshStandardMaterial color="#d4ad64" metalness={0.82} roughness={0.25} />
          </mesh>
        </group>

        {/* ==================== ARTICULATED ARMS WITH DARK-TRIMMED KNIT CUFFS ==================== */}
        <group ref={leftArmRef} position={[-0.205, 0.72, 0]} rotation={[0, 0, 0.14]}>
          <mesh position={[0, -0.13, 0]} castShadow>
            <capsuleGeometry args={[0.048, 0.16, 6, 12]} />
            <meshStandardMaterial color={cardiganCream} roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.205, 0]}>
            <cylinderGeometry args={[0.049, 0.049, 0.03, 10]} />
            <meshStandardMaterial color={cardiganTrim} roughness={0.85} />
          </mesh>
          <mesh position={[0, -0.25, 0.01]} castShadow>
            <sphereGeometry args={[0.05, 10, 10]} />
            <meshStandardMaterial color={skin} roughness={0.8} />
          </mesh>
        </group>
        <group ref={rightArmRef} position={[0.205, 0.72, 0]} rotation={[0, 0, -0.14]}>
          <mesh position={[0, -0.13, 0]} castShadow>
            <capsuleGeometry args={[0.048, 0.16, 6, 12]} />
            <meshStandardMaterial color={cardiganCream} roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.205, 0]}>
            <cylinderGeometry args={[0.049, 0.049, 0.03, 10]} />
            <meshStandardMaterial color={cardiganTrim} roughness={0.85} />
          </mesh>
          <mesh position={[0, -0.25, 0.01]} castShadow>
            <sphereGeometry args={[0.05, 10, 10]} />
            <meshStandardMaterial color={skin} roughness={0.8} />
          </mesh>
        </group>

        {/* ==================== HELD PHYSICAL 3D CD JEWEL CASE (COVER-MAPPED!) ==================== */}
        {holdingSongId && heldCoverTex && (
          <group position={[0, 0.69, 0.27]} rotation={[-0.22, 0, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.31, 0.31, 0.032]} />
              <meshStandardMaterial color="#1f2533" roughness={0.3} />
            </mesh>
            <mesh position={[0, 0, 0.018]}>
              <planeGeometry args={[0.285, 0.285]} />
              <meshStandardMaterial
                map={heldCoverTex}
                emissiveMap={heldCoverTex}
                emissive="#ffe2a8"
                emissiveIntensity={0.28}
              />
            </mesh>
          </group>
        )}

        {/* ==================== Q-VERSION XU SONG HEAD: SIGNATURE FLUFFY HAIR + BLACK LITERARY GLASSES ==================== */}
        <group ref={headRef} position={[0, 1.04, 0]}>
          {/* Smooth Chibi Head */}
          <mesh castShadow>
            <sphereGeometry args={[0.232, 22, 20]} />
            <meshStandardMaterial color={skin} roughness={0.76} />
          </mesh>
          {/* Ears */}
          {[-0.222, 0.222].map((ex) => (
            <mesh key={ex} position={[ex, -0.01, -0.008]}>
              <sphereGeometry args={[0.044, 10, 10]} />
              <meshStandardMaterial color={skin} roughness={0.8} />
            </mesh>
          ))}

          {/* Xu Song's Signature Smooth Layered Dark-Chestnut Nendoroid Hairstyle & Seamless Tapered Bangs */}
          <group>
            {/* Smooth Sleek Hair Dome Crown (tilted gently forward for soft natural hairline!) */}
            <mesh position={[0, 0.048, -0.014]} rotation={[0.09, 0, 0]} scale={[1.05, 1.04, 1.08]} castShadow>
              <sphereGeometry args={[0.246, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
              <meshStandardMaterial color={hairMain} roughness={0.78} />
            </mesh>
            {/* Sleek Back Hair Shell tapering neatly to nape */}
            <mesh position={[0, -0.032, -0.055]} scale={[1.04, 1.02, 1.02]} castShadow>
              <sphereGeometry args={[0.236, 22, 18, Math.PI * 0.65, Math.PI * 1.7, Math.PI * 0.28, Math.PI * 0.52]} />
              <meshStandardMaterial color={hairMain} roughness={0.82} />
            </mesh>
            {/* Seamless Side-Parted Forehead Bangs (base tucked 100% INSIDE hair dome, tips grazing glasses brow!) */}
            {[
              { pos: [-0.135, 0.102, 0.156] as [number, number, number], ry: -0.45, rz: 0.22, r: 0.052, h: 0.118 },
              { pos: [-0.068, 0.106, 0.19] as [number, number, number], ry: -0.2, rz: 0.12, r: 0.056, h: 0.122 },
              { pos: [0.008, 0.108, 0.198] as [number, number, number], ry: 0.05, rz: -0.1, r: 0.058, h: 0.126 },
              { pos: [0.082, 0.105, 0.186] as [number, number, number], ry: 0.24, rz: -0.18, r: 0.054, h: 0.12 },
              { pos: [0.142, 0.098, 0.15] as [number, number, number], ry: 0.48, rz: -0.24, r: 0.05, h: 0.115 },
            ].map((lock, i) => (
              <mesh
                key={`bang-${i}`}
                position={lock.pos}
                rotation={[Math.PI - 0.38, lock.ry, lock.rz]}
                scale={[1.05, 1.0, 0.62]}
                castShadow
              >
                <coneGeometry args={[lock.r, lock.h, 10]} />
                <meshStandardMaterial color={i === 2 ? hairHighlight : hairMain} roughness={0.78} />
              </mesh>
            ))}
            {/* Neat Tapered Sideburn Locks tucked seamlessly under hair dome beside ears & glasses temples */}
            {[-0.2, 0.2].map((sx, idx) => (
              <mesh
                key={`side-${idx}`}
                position={[sx, 0.028, 0.058]}
                rotation={[Math.PI - 0.22, 0, idx === 0 ? 0.14 : -0.14]}
                scale={[0.58, 1.0, 0.85]}
              >
                <coneGeometry args={[0.052, 0.16, 10]} />
                <meshStandardMaterial color={hairMain} roughness={0.8} />
              </mesh>
            ))}
          </group>

          {/* Expressive Gentle Dark Eyes + Twin Catchlights (blinks naturally!) */}
          <group ref={eyesRef} position={[0, 0.005, 0.214]}>
            {[-0.082, 0.082].map((ex, i) => (
              <group key={i} position={[ex, 0, 0]}>
                <mesh>
                  <sphereGeometry args={[0.027, 10, 10]} />
                  <meshStandardMaterial color="#181518" roughness={0.12} />
                </mesh>
                <mesh position={[0.009, 0.01, 0.021]}>
                  <sphereGeometry args={[0.009, 6, 6]} />
                  <meshBasicMaterial color="#ffffff" />
                </mesh>
                <mesh position={[-0.008, -0.008, 0.021]}>
                  <sphereGeometry args={[0.0045, 6, 6]} />
                  <meshBasicMaterial color="#fff8e8" />
                </mesh>
              </group>
            ))}
          </group>

          {/* Warm Soft Blush & Calm Literary Smile */}
          {[-0.126, 0.126].map((cx) => (
            <mesh key={cx} position={[cx, -0.048, 0.194]}>
              <sphereGeometry args={[0.026, 8, 8]} />
              <meshStandardMaterial color="#f49aa4" transparent opacity={0.48} />
            </mesh>
          ))}
          <mesh position={[0, -0.07, 0.22]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.026, 0.0068, 6, 14, Math.PI]} />
            <meshStandardMaterial color="#8c4e44" />
          </mesh>

          {/* Xu Song's Iconic Sleek Black-Frame Rectangular-Rounded Literary Glasses + Glossy Lenses & Temples! */}
          <group position={[0, 0.006, 0.242]}>
            {[-0.086, 0.086].map((gx) => (
              <group key={gx} position={[gx, 0, 0]}>
                {/* Top, Bottom, Left, Right Sleek Black Rectangular-Rounded Rim Bars */}
                <mesh position={[0, 0.046, 0]}>
                  <boxGeometry args={[0.128, 0.015, 0.016]} />
                  <meshStandardMaterial color={frameBlack} roughness={0.28} metalness={0.15} />
                </mesh>
                <mesh position={[0, -0.044, 0]}>
                  <boxGeometry args={[0.122, 0.012, 0.015]} />
                  <meshStandardMaterial color={frameBlack} roughness={0.28} metalness={0.15} />
                </mesh>
                <mesh position={[-0.06, 0.001, 0]}>
                  <boxGeometry args={[0.013, 0.095, 0.015]} />
                  <meshStandardMaterial color={frameBlack} roughness={0.28} metalness={0.15} />
                </mesh>
                <mesh position={[0.06, 0.001, 0]}>
                  <boxGeometry args={[0.013, 0.095, 0.015]} />
                  <meshStandardMaterial color={frameBlack} roughness={0.28} metalness={0.15} />
                </mesh>
                {/* Subtle Glossy Reflective Glass Lens */}
                <mesh position={[0, 0.001, -0.002]}>
                  <planeGeometry args={[0.108, 0.078]} />
                  <meshPhysicalMaterial
                    color="#dff0ff"
                    transparent
                    opacity={0.22}
                    roughness={0.05}
                    clearcoat={1}
                  />
                </mesh>
              </group>
            ))}
            {/* Black Nose Bridge */}
            <mesh position={[0, 0.022, 0]}>
              <boxGeometry args={[0.052, 0.013, 0.014]} />
              <meshStandardMaterial color={frameBlack} roughness={0.28} />
            </mesh>
            {/* Left & Right Glasses Temples extending cleanly back to his ears */}
            {[-0.155, 0.155].map((tx) => (
              <mesh key={tx} position={[tx, 0.022, -0.11]} rotation={[0, tx < 0 ? 0.25 : -0.25, 0]}>
                <boxGeometry args={[0.01, 0.012, 0.23]} />
                <meshStandardMaterial color={frameBlack} roughness={0.3} />
              </mesh>
            ))}
          </group>
        </group>
          </>
        )}

        {/* Held 3D CD Jewel Case cradled cleanly between BOTH open palms (exact Blender-verified coordinates, zero hand clipping!) */}
        {customModel?.storekeeperModel && holdingSongId && heldCoverTex && (
          <group position={[0, 0.583, 0.33]} rotation={[-0.14, 0, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.21, 0.21, 0.022]} />
              <meshStandardMaterial color="#1f2533" roughness={0.3} />
            </mesh>
            <mesh position={[0, 0, 0.012]}>
              <planeGeometry args={[0.194, 0.194]} />
              <meshStandardMaterial
                map={heldCoverTex}
                emissiveMap={heldCoverTex}
                emissive="#ffe2a8"
                emissiveIntensity={0.28}
              />
            </mesh>
          </group>
        )}

        {/* Soft Floating Speech Bubble ONLY during active CD Delivery or after clicking Storekeeper (never on hover!) */}
        {showSpeech && (
          <Html position={[0, 1.56, 0]} center style={{ pointerEvents: 'none' }}>
            <div className="px-3 py-1 rounded-full bg-[#0e1628]/92 border border-amber-300/50 text-amber-50 text-[11px] whitespace-nowrap shadow-lg backdrop-blur-md">
              ☕ 小店长：{keeperMessage}
            </div>
          </Html>
        )}
      </group>
    </group>
  );
};
