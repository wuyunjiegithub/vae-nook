import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useNookStore } from '../store/useNookStore';
import { CompassDir, ViewSpace } from '../types/archive';
import { doorMotionRef } from './doorMotionRef';
import { gromitMotionRef } from './gromitMotionRef';
import { keeperMotionRef } from './keeperMotionRef';

/**
 * Multi-Mode Bookstore Camera Rig:
 * 1) OUTDOOR ('outdoor'): Smooth 360° exterior orbit around the solitary bookstore island.
 * 2) DOORWAY WALK-IN ('outdoor' -> 'floor1'): Glides to the floral entrance arch, swings open
 *    the hinged wooden front door, walks cleanly THROUGH the doorway into Floor 1, then closes door!
 * 3) INDOOR FLOOR 1 & FLOOR 2 ('floor1' / 'floor2'):
 *    - Left-click drag: smooth 360° look-around
 *    - Right-click drag: smooth floor-clamped panning/strolling (essential for browsing & clicking
 *      any book along the 6.8m Floor 2 bookcase without clipping through any wall!)
 * 4) FOLLOW KEEPER / FOLLOW GROMIT: Free 360° orbit + wheel zoom with eye-level pet framing.
 * 5) DOLLHOUSE ('dollhouse'): Miniature overhead cutaway diorama view.
 */

const COMPASS_ANGLES: Record<CompassDir, { dx: number; dz: number }> = {
  N: { dx: 0, dz: -1 },
  E: { dx: 1, dz: 0 },
  S: { dx: 0, dz: 1 },
  W: { dx: -1, dz: 0 },
};

function getIndoorCameraPose(floor: 'floor1' | 'floor2', dir: CompassDir) {
  if (floor === 'floor1') {
    const radius = 0.28;
    if (dir === 'W') {
      // Natural warm welcoming view facing directly across the room to the Coffee Bar & Wall Lyrics Screen!
      const pos = new THREE.Vector3(1.55, 1.68, 1.42);
      const lookDir = new THREE.Vector3(-1.0, -0.02, 0.03).normalize();
      const target = pos.clone().addScaledVector(lookDir, radius);
      return { pos, target };
    }
    const origin = new THREE.Vector3(0.0, 1.72, 0.15);
    const vec = COMPASS_ANGLES[dir];
    const target = origin.clone();
    const pos = origin.clone().add(new THREE.Vector3(-vec.dx * radius, 0.02, -vec.dz * radius));
    return { pos, target };
  }

  const radius = 0.3;
  if (dir === 'S') {
    const pos = new THREE.Vector3(-1.85, 4.92, -2.25);
    const lookDir = new THREE.Vector3(0.55, -0.16, 0.82).normalize();
    const target = pos.clone().addScaledVector(lookDir, radius);
    return { pos, target };
  }
  if (dir === 'W') {
    const pos = new THREE.Vector3(0.45, 4.86, -1.62);
    const lookDir = new THREE.Vector3(-0.96, -0.14, -0.22).normalize();
    const target = pos.clone().addScaledVector(lookDir, radius);
    return { pos, target };
  }
  if (dir === 'E') {
    const pos = new THREE.Vector3(-0.45, 4.86, -1.62);
    const lookDir = new THREE.Vector3(0.96, -0.14, -0.22).normalize();
    const target = pos.clone().addScaledVector(lookDir, radius);
    return { pos, target };
  }
  const pos = new THREE.Vector3(0.0, 4.74, -0.82);
  const lookDir = new THREE.Vector3(0.0, -0.06, -1.0).normalize();
  const target = pos.clone().addScaledVector(lookDir, radius);
  return { pos, target };
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

interface ScriptedWalkAnim {
  active: boolean;
  kind: 'door' | 'stairs';
  elapsed: number;
  duration: number;
  startPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  endPos: THREE.Vector3;
  endTarget: THREE.Vector3;
}

const INDOOR_DEFAULT_FOV = 58;
const INDOOR_MIN_FOV = 32;
const INDOOR_MAX_FOV = 68;

export const CameraRig: React.FC = () => {
  const viewSpace = useNookStore((s) => s.viewSpace);
  const compassDir = useNookStore((s) => s.compassDir);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera, gl } = useThree();

  const desiredPos = useRef(new THREE.Vector3(14.8, 7.6, 15.6));
  const desiredTarget = useRef(new THREE.Vector3(0, 2.7, 0.1));
  const transitioning = useRef(false);
  const prevViewSpaceRef = useRef<ViewSpace>(viewSpace);
  const indoorTargetFovRef = useRef<number>(INDOOR_DEFAULT_FOV);
  const indoorDollyPendingRef = useRef<number>(0);

  const doorWalkRef = useRef<ScriptedWalkAnim>({
    active: false,
    kind: 'door',
    elapsed: 0,
    duration: 4.2,
    startPos: new THREE.Vector3(),
    startTarget: new THREE.Vector3(),
    endPos: new THREE.Vector3(),
    endTarget: new THREE.Vector3(),
  });

  const followStepDelta = useRef(new THREE.Vector3());
  const followNextTarget = useRef(new THREE.Vector3());
  const tmpVecA = useRef(new THREE.Vector3());
  const tmpVecB = useRef(new THREE.Vector3());
  const tmpVecC = useRef(new THREE.Vector3());
  const tmpOffset = useRef(new THREE.Vector3());

  const isIndoorCompass = viewSpace === 'floor1' || viewSpace === 'floor2';
  const isFollowKeeper = viewSpace === 'follow_keeper';
  const isFollowGromit = viewSpace === 'follow_gromit';
  const isFollowActor = isFollowKeeper || isFollowGromit;

  // Bounded Indoor Mouse-Wheel Zoom (smooth optical FOV zoom + clamped step forward/back — NEVER infinite!)
  useEffect(() => {
    if (!isIndoorCompass) return;
    const dom = gl.domElement;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      // Cancel transition immediately if user starts zooming
      transitioning.current = false;
      const step = Math.sign(e.deltaY) * Math.min(1, Math.abs(e.deltaY) / 100);
      // Scroll UP (deltaY < 0) => zoom in (narrower FOV + gentle forward glide)
      // Scroll DOWN (deltaY > 0) => zoom out (wider FOV + gentle step back, strictly bounded!)
      indoorTargetFovRef.current = THREE.MathUtils.clamp(
        indoorTargetFovRef.current + step * 3.4,
        INDOOR_MIN_FOV,
        INDOOR_MAX_FOV
      );
      indoorDollyPendingRef.current = THREE.MathUtils.clamp(
        indoorDollyPendingRef.current - step * 0.24,
        -0.8,
        0.8
      );
    };
    dom.addEventListener('wheel', onWheel, { passive: false });
    return () => dom.removeEventListener('wheel', onWheel);
  }, [isIndoorCompass, gl.domElement]);

  useEffect(() => {
    const prevSpace = prevViewSpaceRef.current;
    prevViewSpaceRef.current = viewSpace;

    // Cancel any previous doorway animation cleanly & reset indoor zoom cleanly
    doorWalkRef.current.active = false;
    doorMotionRef.targetOpen = 0;
    if (controlsRef.current) controlsRef.current.enabled = true;
    indoorTargetFovRef.current = INDOOR_DEFAULT_FOV;
    indoorDollyPendingRef.current = 0;

    if (viewSpace === 'outdoor') {
      desiredPos.current.set(14.8, 7.6, 15.6);
      desiredTarget.current.set(0, 2.7, 0.1);
      transitioning.current = true;
    } else if (viewSpace === 'dollhouse') {
      desiredPos.current.set(9.4, 7.8, 10.6);
      desiredTarget.current.set(0.1, 2.1, -0.5);
      transitioning.current = true;
    } else if (viewSpace === 'floor1' || viewSpace === 'floor2') {
      const { pos, target } = getIndoorCameraPose(viewSpace, compassDir);
      desiredPos.current.copy(pos);
      desiredTarget.current.copy(target);

      // 1) Slow, atmospheric front-door push-open entry -> calmly step inside facing the Coffee Bar!
      if (viewSpace === 'floor1' && prevSpace === 'outdoor' && controlsRef.current) {
        doorWalkRef.current = {
          active: true,
          kind: 'door',
          elapsed: 0,
          duration: 4.2,
          startPos: camera.position.clone(),
          startTarget: controlsRef.current.target.clone(),
          endPos: pos.clone(),
          endTarget: target.clone(),
        };
        doorMotionRef.targetOpen = 0; // Keep door closed until camera reaches the doorstep!
        controlsRef.current.enabled = false;
        transitioning.current = false;
      } else if (
        viewSpace === 'floor2' &&
        (prevSpace === 'floor1' || prevSpace === 'follow_keeper' || prevSpace === 'follow_gromit') &&
        controlsRef.current
      ) {
        // 2) Authentic architectural wooden staircase walk-up through the open stairwell (ZERO ceiling clipping!)
        doorWalkRef.current = {
          active: true,
          kind: 'stairs',
          elapsed: 0,
          duration: 3.15,
          startPos: camera.position.clone(),
          startTarget: controlsRef.current.target.clone(),
          endPos: pos.clone(),
          endTarget: target.clone(),
        };
        controlsRef.current.enabled = false;
        transitioning.current = false;
      } else {
        if (controlsRef.current) controlsRef.current.enabled = true;
        transitioning.current = true;
      }
    } else if (viewSpace === 'follow_keeper') {
      const kp = keeperMotionRef.position;
      desiredTarget.current.set(kp.x, kp.y + 0.88, kp.z);
      desiredPos.current.set(
        THREE.MathUtils.clamp(kp.x - 0.55, -3.5, 3.5),
        2.02,
        THREE.MathUtils.clamp(kp.z + 2.15, -2.6, 3.45)
      );
      transitioning.current = true;
    } else if (viewSpace === 'follow_gromit') {
      const gp = gromitMotionRef.position;
      desiredTarget.current.set(gp.x, gp.y + 0.24, gp.z);
      desiredPos.current.set(
        THREE.MathUtils.clamp(gp.x - 1.18, -3.4, 3.4),
        0.78,
        THREE.MathUtils.clamp(gp.z + 1.05, -2.4, 3.4)
      );
      transitioning.current = true;
    }
  }, [viewSpace, compassDir, camera]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const cam = camera as THREE.PerspectiveCamera;
    const targetFov = isIndoorCompass ? indoorTargetFovRef.current : isFollowActor ? 52 : 40;
    if (Math.abs(cam.fov - targetFov) > 0.08) {
      cam.fov = THREE.MathUtils.lerp(cam.fov, targetFov, Math.min(1, delta * 7.5));
      cam.updateProjectionMatrix();
    }

    const controls = controlsRef.current;
    if (!controls) return;

    // ==================== SCRIPTED ARCHITECTURAL WALK-IN (FRONT DOOR OR WOODEN STAIRCASE!) ====================
    // Controls are temporarily disabled during scripted walks so OrbitControls' tight indoor
    // maxDistance (0.35m) NEVER clamps or injects unwanted rotation spin!
    if (doorWalkRef.current.active) {
      const anim = doorWalkRef.current;
      anim.elapsed += delta;
      const u = Math.min(1, anim.elapsed / anim.duration);
      const lookPt = new THREE.Vector3();

      if (anim.kind === 'stairs') {
        // Authentic 3-stage climb right up the West wooden staircase through the open Floor 2 stairwell!
        const pFoot = tmpVecA.current.set(-3.95, 1.88, 0.28);
        const pMidStairs = tmpVecB.current.set(-4.04, 3.42, -1.45);
        const pTopLanding = new THREE.Vector3(-3.92, 4.82, -3.12);
        const tUpStairs = tmpVecC.current.set(-4.02, 3.95, -3.35);
        const tLoftPanorama = new THREE.Vector3(-0.85, 4.68, -2.05);

        if (u < 0.28) {
          // Stage 1: Walk cleanly to the foot of the wooden stairs facing upward
          const s = smoothstep(u / 0.28);
          camera.position.lerpVectors(anim.startPos, pFoot, s);
          lookPt.lerpVectors(anim.startTarget, tUpStairs, s);
        } else if (u < 0.74) {
          // Stage 2: Smoothly ascend step-by-step right up the open stairwell to the Floor 2 landing!
          const s = smoothstep((u - 0.28) / 0.46);
          const inv = 1 - s;
          camera.position.set(
            inv * inv * pFoot.x + 2 * inv * s * pMidStairs.x + s * s * pTopLanding.x,
            inv * inv * pFoot.y + 2 * inv * s * pMidStairs.y + s * s * pTopLanding.y,
            inv * inv * pFoot.z + 2 * inv * s * pMidStairs.z + s * s * pTopLanding.z
          );
          lookPt.lerpVectors(tUpStairs, tLoftPanorama, s);
        } else {
          // Stage 3: Step off the top landing smoothly into the Floor 2 viewing spot!
          const s = smoothstep((u - 0.74) / 0.26);
          camera.position.lerpVectors(pTopLanding, anim.endPos, s);
          lookPt.lerpVectors(tLoftPanorama, anim.endTarget, s);
        }
      } else {
        const pArriveDoor = tmpVecA.current.set(2.85, 1.72, 6.25);
        const pPushDoor = tmpVecB.current.set(2.85, 1.70, 5.25);
        const pThreshold = new THREE.Vector3(2.82, 1.69, 3.72);
        const pInsideFoyer = new THREE.Vector3(2.12, 1.68, 1.72);
        const tDoorFace = tmpVecC.current.set(2.82, 1.66, 3.80);
        const tBarView = new THREE.Vector3(-3.80, 1.72, 1.55);

        if (u < 0.30) {
          // Stage 1 (0.0s–1.26s): Calmly glide right up to the closed wooden front door
          const s = smoothstep(u / 0.30);
          camera.position.lerpVectors(anim.startPos, pArriveDoor, s);
          lookPt.lerpVectors(anim.startTarget, tDoorFace, s);
          doorMotionRef.targetOpen = 0;
        } else if (u < 0.58) {
          // Stage 2 (1.26s–2.44s): Pause right outside & slowly push the wooden door inward open BEFORE entering!
          const s = smoothstep((u - 0.30) / 0.28);
          camera.position.lerpVectors(pArriveDoor, pPushDoor, s);
          lookPt.lerpVectors(tDoorFace, tBarView, s * 0.14);
          doorMotionRef.targetOpen = 1;
        } else if (u < 0.86) {
          // Stage 3 (2.44s–3.61s): Step smoothly through the open doorway straight inside, turning gaze cleanly to the Coffee Bar!
          const s = smoothstep((u - 0.58) / 0.28);
          const inv = 1 - s;
          camera.position.set(
            inv * inv * pPushDoor.x + 2 * inv * s * pThreshold.x + s * s * pInsideFoyer.x,
            inv * inv * pPushDoor.y + 2 * inv * s * pThreshold.y + s * s * pInsideFoyer.y,
            inv * inv * pPushDoor.z + 2 * inv * s * pThreshold.z + s * s * pInsideFoyer.z
          );
          const startLook = tDoorFace.clone().lerp(tBarView, 0.14);
          lookPt.lerpVectors(startLook, tBarView, s);
          doorMotionRef.targetOpen = 1;
        } else {
          // Stage 4 (3.61s–4.20s): Settle effortlessly directly facing the Coffee Bar & Lyrics Screen while door closes softly!
          const s = smoothstep((u - 0.86) / 0.14);
          camera.position.lerpVectors(pInsideFoyer, anim.endPos, s);
          lookPt.lerpVectors(tBarView, anim.endTarget, s);
          doorMotionRef.targetOpen = 0;
        }
      }

      camera.lookAt(lookPt);

      if (u >= 1) {
        anim.active = false;
        doorMotionRef.targetOpen = 0;
        camera.position.copy(anim.endPos);
        controls.target.copy(anim.endTarget);
        const prevDamp = controls.enableDamping;
        controls.enableDamping = false;
        controls.enabled = true;
        controls.update();
        controls.enableDamping = prevDamp;
      }
      return;
    }

    // ==================== FOLLOW ACTOR (FREE 360° ORBIT + ZOOM) ====================
    if (isFollowActor) {
      const livePos = isFollowKeeper ? keeperMotionRef.position : gromitMotionRef.position;
      const focusY = isFollowKeeper ? livePos.y + 0.88 : livePos.y + 0.24;
      followNextTarget.current.set(livePos.x, focusY, livePos.z);

      if (transitioning.current) {
        desiredTarget.current.copy(followNextTarget.current);
        const alpha = Math.min(1, delta * 6.0);
        camera.position.lerp(desiredPos.current, alpha);
        controls.target.lerp(desiredTarget.current, alpha);
        controls.update();
        if (
          camera.position.distanceTo(desiredPos.current) < 0.08 &&
          controls.target.distanceTo(desiredTarget.current) < 0.08
        ) {
          transitioning.current = false;
        }
        return;
      }

      const smoothAlpha = Math.min(1, delta * 8.0);
      followStepDelta.current
        .copy(followNextTarget.current)
        .sub(controls.target)
        .multiplyScalar(smoothAlpha);
      controls.target.add(followStepDelta.current);
      camera.position.add(followStepDelta.current);

      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -4.32, 4.32);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, -3.62, 3.72);
      const maxCeilY = camera.position.z < -0.3 ? 2.92 : 3.85;
      camera.position.y = THREE.MathUtils.clamp(
        camera.position.y,
        isFollowGromit ? 0.5 : 0.58,
        maxCeilY
      );

      controls.update();
      return;
    }

    // ==================== NORMAL TRANSITIONS, INDOOR SCROLL DOLLY & ROOM BOUNDS CLAMPING ====================
    if (!transitioning.current) {
      if (viewSpace === 'floor1' || viewSpace === 'floor2') {
        let moved = false;

        // Apply damped horizontal scroll-wheel dolly along current view vector!
        if (Math.abs(indoorDollyPendingRef.current) > 0.002) {
          const step = indoorDollyPendingRef.current * Math.min(1, delta * 10);
          indoorDollyPendingRef.current -= step;
          tmpVecA.current.copy(controls.target).sub(camera.position);
          tmpVecA.current.y = 0;
          if (tmpVecA.current.lengthSq() > 0.0001) {
            tmpVecA.current.normalize().multiplyScalar(step);
            camera.position.add(tmpVecA.current);
            controls.target.add(tmpVecA.current);
            moved = true;
          }
        }

        // Keep indoor panning & scroll-zoom strictly inside safe architectural walls (NEVER infinite!)
        tmpOffset.current.copy(camera.position).sub(controls.target);
        const minX = viewSpace === 'floor2' ? -3.35 : -3.05;
        const maxX = viewSpace === 'floor2' ? 3.35 : 3.05;
        const minY = viewSpace === 'floor2' ? 4.45 : 1.38;
        const maxY = viewSpace === 'floor2' ? 5.18 : 2.25;
        const minZ = viewSpace === 'floor2' ? -2.85 : -2.45;
        const maxZ = viewSpace === 'floor2' ? -0.78 : 2.85;

        const cx = THREE.MathUtils.clamp(controls.target.x, minX, maxX);
        const cy = THREE.MathUtils.clamp(controls.target.y, minY, maxY);
        const cz = THREE.MathUtils.clamp(controls.target.z, minZ, maxZ);

        if (cx !== controls.target.x || cy !== controls.target.y || cz !== controls.target.z) {
          controls.target.set(cx, cy, cz);
          camera.position.copy(controls.target).add(tmpOffset.current);
          moved = true;
        }
        if (moved) controls.update();
      } else if (viewSpace === 'outdoor') {
        const overOuterRing =
          Math.abs(camera.position.x) > 12.2 || Math.abs(camera.position.z) > 11.4;
        const minSafeY = overOuterRing ? 6.0 : 5.2;
        if (camera.position.y < minSafeY) {
          camera.position.y = THREE.MathUtils.lerp(camera.position.y, minSafeY, 0.35);
          controls.update();
        }
      }
      return;
    }

    const alpha = Math.min(1, delta * 5.2);
    camera.position.lerp(desiredPos.current, alpha);
    controls.target.lerp(desiredTarget.current, alpha);
    controls.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.025 &&
      controls.target.distanceTo(desiredTarget.current) < 0.025
    ) {
      transitioning.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      enablePan={isIndoorCompass}
      screenSpacePanning
      panSpeed={isIndoorCompass ? 7.5 : 1.0}
      enableZoom={!isIndoorCompass}
      enableRotate
      rotateSpeed={isIndoorCompass ? -0.55 : 0.78}
      minDistance={
        isIndoorCompass ? 0.2 : isFollowActor ? 0.85 : viewSpace === 'dollhouse' ? 7.5 : 12.8
      }
      maxDistance={isIndoorCompass ? 0.35 : isFollowActor ? 3.8 : 25.5}
      minPolarAngle={
        viewSpace === 'floor2'
          ? Math.PI / 2 - 0.36
          : isIndoorCompass
            ? Math.PI / 2 - 0.14
            : isFollowActor
              ? 0.45
              : 0.28
      }
      maxPolarAngle={
        viewSpace === 'floor2'
          ? Math.PI / 2 + 0.22
          : isIndoorCompass
            ? Math.PI / 2 + 0.14
            : isFollowGromit
              ? Math.PI / 2 + 0.04
              : isFollowActor
                ? Math.PI / 2 - 0.05
                : viewSpace === 'outdoor'
                  ? Math.PI / 2 - 0.28
                  : Math.PI / 2 - 0.12
      }
      onStart={() => {
        transitioning.current = false;
        doorWalkRef.current.active = false;
        doorMotionRef.targetOpen = 0;
      }}
    />
  );
};
