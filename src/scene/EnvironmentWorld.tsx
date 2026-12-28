import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import { useNookStore } from '../store/useNookStore';
import { SeasonType, WeatherType } from '../types/archive';
import { createSidewalkPaverTexture } from '../utils/proceduralTextures';
import { OppositeStreetScene } from './OppositeStreetProps';
import { SeasonalWorldDecor } from './SeasonalDecorProps';

/** Computes vibrant sunny-vs-stormy atmospheric sky, lighting, and twilight mood from 0..24 hour */
export function computeDaylightParams(hour: number, weather: WeatherType) {
  const angle = ((hour - 6) / 24) * Math.PI * 2;
  const sunY = Math.sin(angle);
  const sunX = Math.cos(angle);
  const sunZ = 0.42;

  const daylight = THREE.MathUtils.smoothstep(sunY, -0.16, 0.26);
  const twilight = Math.exp(-Math.pow(sunY / 0.25, 2));
  const nightFactor = 1 - daylight;
  const isStormy = weather === 'rain' ? 0.56 : weather === 'snow' ? 0.34 : 0;

  // Vivid Ghibli azure-cobalt daytime sky when Clear ("晴朗"), dramatic golden sunrise/sunset,
  // and deep sapphire velvet clear night! Only rain/snow adds moody overcast clouds/mist.
  const topNight = new THREE.Color('#07122b');
  const topDay = new THREE.Color('#1d72e8');
  const topTwilight = new THREE.Color('#2d3a78');
  const skyTop = topNight.clone().lerp(topDay, daylight).lerp(topTwilight, twilight * 0.58);

  const horizonNight = new THREE.Color('#162a4f');
  const horizonDay = new THREE.Color('#b8e6ff');
  const horizonTwilight = new THREE.Color('#ff9d5c');
  const skyHorizon = horizonNight
    .clone()
    .lerp(horizonDay, daylight)
    .lerp(horizonTwilight, twilight * 0.85);

  const stormTint = weather === 'snow' ? new THREE.Color('#7a8da3') : new THREE.Color('#2c394d');
  skyTop.lerp(stormTint, isStormy * (0.42 + daylight * 0.58));
  skyHorizon.lerp(stormTint, isStormy * (0.38 + daylight * 0.52));

  const sunColor = new THREE.Color('#ffe6bd')
    .lerp(new THREE.Color('#fff9ec'), THREE.MathUtils.clamp(sunY * 2.2, 0, 1))
    .lerp(new THREE.Color('#ff8e47'), twilight * 0.72);

  // Crisp bright sunlight when Clear (up to 3.25) vs muted diffused light during rain/snow!
  const sunIntensity = Math.max(0, daylight * 3.25 * (1 - isStormy * 0.62));
  const moonIntensity = nightFactor * (weather === 'clear' ? 0.62 : 0.36);

  return {
    sunPos: new THREE.Vector3(sunX * 36, Math.max(-10, sunY * 32), sunZ * 24),
    moonPos: new THREE.Vector3(-sunX * 34, Math.max(-10, -sunY * 28), -sunZ * 22),
    daylight,
    twilight,
    nightFactor,
    skyTop,
    skyHorizon,
    sunColor,
    sunIntensity,
    moonIntensity,
    lightsOn: nightFactor > 0.34 || weather === 'rain',
  };
}

const SEASON_PALETTES: Record<
  SeasonType,
  { foliage: [string, string, string]; grass: string; particle: string }
> = {
  spring: {
    foliage: ['#f2b5c8', '#fad9e4', '#e89ab4'],
    grass: '#6e9669',
    particle: '#ffd0df',
  },
  summer: {
    foliage: ['#4d8c5c', '#69a874', '#3d734b'],
    grass: '#588255',
    particle: '#ffe98a',
  },
  autumn: {
    foliage: ['#cf763c', '#e6ad55', '#b55236'],
    grass: '#877652',
    particle: '#e89046',
  },
  winter: {
    foliage: ['#4b646e', '#5f7a85', '#e9f2f9'],
    grass: '#cbd9e6',
    particle: '#ffffff',
  },
};

const SkyDome: React.FC<{ topColor: THREE.Color; horizonColor: THREE.Color }> = ({
  topColor,
  horizonColor,
}) => {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      uTopColor: { value: topColor.clone() },
      uHorizonColor: { value: horizonColor.clone() },
    }),
    []
  );

  useFrame(() => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTopColor.value.lerp(topColor, 0.08);
    matRef.current.uniforms.uHorizonColor.value.lerp(horizonColor, 0.08);
  });

  return (
    <mesh scale={[125, 125, 125]}>
      <sphereGeometry args={[1, 24, 16]} />
      <shaderMaterial
        ref={matRef}
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `}
        fragmentShader={`
          uniform vec3 uTopColor;
          uniform vec3 uHorizonColor;
          varying vec3 vWorldPos;
          void main() {
            float h = normalize(vWorldPos).y;
            float t = pow(max(h, 0.0), 0.52);
            vec3 col = mix(uHorizonColor, uTopColor, t);
            gl_FragColor = vec4(col, 1.0);
          }
        `}
      />
    </mesh>
  );
};

const CartoonClouds: React.FC<{ daylight: number; weather: WeatherType; wind: number }> = ({
  daylight,
  weather,
  wind,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const clouds = useMemo(
    () => [
      { pos: [-24, 18, -28] as [number, number, number], scale: 1.6 },
      { pos: [8, 20, -32] as [number, number, number], scale: 1.9 },
      { pos: [26, 17, -16] as [number, number, number], scale: 1.45 },
      { pos: [-26, 18.5, 16] as [number, number, number], scale: 1.6 },
      { pos: [20, 17.5, 24] as [number, number, number], scale: 1.5 },
    ],
    []
  );

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const speed = 0.25 + wind * 1.4;
    groupRef.current.children.forEach((child, idx) => {
      child.position.x += delta * speed * (0.8 + (idx % 3) * 0.2);
      if (child.position.x > 40) child.position.x = -40;
    });
  });

  const cloudColor = useMemo(() => {
    const base = new THREE.Color('#243554').lerp(new THREE.Color('#ffffff'), daylight);
    if (weather === 'rain') base.lerp(new THREE.Color('#475569'), 0.72);
    if (weather === 'snow') base.lerp(new THREE.Color('#cbd8e6'), 0.4);
    return base;
  }, [daylight, weather]);

  const cloudEmissive = weather === 'clear' ? daylight * 0.42 : 0;

  return (
    <group ref={groupRef}>
      {clouds.map((c, idx) => (
        <group key={idx} position={c.pos} scale={c.scale}>
          <mesh>
            <sphereGeometry args={[1.4, 14, 12]} />
            <meshStandardMaterial
              color={cloudColor}
              emissive="#eef7ff"
              emissiveIntensity={cloudEmissive}
              roughness={0.92}
            />
          </mesh>
          <mesh position={[-1.2, -0.25, 0.1]}>
            <sphereGeometry args={[1.0, 12, 10]} />
            <meshStandardMaterial
              color={cloudColor}
              emissive="#eef7ff"
              emissiveIntensity={cloudEmissive}
              roughness={0.92}
            />
          </mesh>
          <mesh position={[1.2, -0.2, -0.1]}>
            <sphereGeometry args={[1.1, 12, 10]} />
            <meshStandardMaterial
              color={cloudColor}
              emissive="#eef7ff"
              emissiveIntensity={cloudEmissive}
              roughness={0.92}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Distant shadowed urban skyline silhouette ring far beyond the 4-sided surrounding road */
const DistantCitySkyline: React.FC<{ lightsOn: boolean; daylight: number }> = ({
  lightsOn,
  daylight,
}) => {
  const towers = useMemo(() => {
    const list: {
      x: number;
      z: number;
      w: number;
      h: number;
      d: number;
      rotY: number;
      layer: number;
      seed: number;
    }[] = [];

    const total = 44;
    for (let i = 0; i < total; i++) {
      const angle = (i / total) * Math.PI * 2 + (i % 2) * 0.05;
      const layer = i % 3;
      // Keep skyline cleanly outside the max exterior camera orbit radius (25.5m) so orbit NEVER clips!
      const radius = 36 + layer * 6.2 + ((i * 19) % 5);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const w = 2.8 + ((i * 13) % 4) * 1.0;
      const d = 2.8 + ((i * 7) % 3) * 0.85;
      const h =
        layer === 2
          ? 14 + ((i * 29) % 11)
          : layer === 1
            ? 9 + ((i * 17) % 6)
            : 5.5 + ((i * 11) % 4);
      list.push({ x, z, w, h, d, rotY: -angle, layer, seed: i });
    }
    return list;
  }, []);

  const baseSilhouette = useMemo(
    () => new THREE.Color('#0c1526').lerp(new THREE.Color('#7f9ec2'), daylight * 0.72),
    [daylight]
  );
  const farSilhouette = useMemo(
    () => new THREE.Color('#121e33').lerp(new THREE.Color('#9ab6d6'), daylight * 0.78),
    [daylight]
  );

  return (
    <group>
      {towers.map((b, idx) => {
        const col = b.layer === 0 ? baseSilhouette : farSilhouette;
        return (
          <group key={idx} position={[b.x, 0, b.z]} rotation={[0, b.rotY, 0]}>
            <mesh position={[0, b.h / 2, 0]}>
              <boxGeometry args={[b.w, b.h, b.d]} />
              <meshStandardMaterial color={col} roughness={0.98} />
            </mesh>
            {lightsOn &&
              [0, 1, 2].map((wi) => {
                if ((b.seed + wi) % 2 !== 0) return null;
                const wy = 2.8 + wi * (b.h * 0.24);
                if (wy > b.h - 1.2) return null;
                const wx = (((b.seed + wi * 3) % 3) - 1) * (b.w * 0.22);
                return (
                  <mesh key={wi} position={[-b.w / 2 - 0.03, wy, wx]} rotation={[0, -Math.PI / 2, 0]}>
                    <planeGeometry args={[0.32, 0.42]} />
                    <meshBasicMaterial color="#ffd996" transparent opacity={0.44} />
                  </mesh>
                );
              })}
          </group>
        );
      })}
    </group>
  );
};

/**
 * Seamlessly Connected Hierarchical Branch Segment:
 * Origin (0,0,0) is ALWAYS the exact base joint of the branch (with a smooth bark knuckle sphere),
 * and (0, length, 0) is ALWAYS the exact tip where child branches/twigs attach — making it
 * mathematically impossible for branches or snow caps to EVER detach from the trunk!
 */
const TreeBranchNode: React.FC<{
  position?: [number, number, number];
  rotation?: [number, number, number];
  length: number;
  rBottom: number;
  rTop: number;
  barkColor: string;
  isWinter: boolean;
  withSnowCap?: boolean;
  children?: React.ReactNode;
}> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  length,
  rBottom,
  rTop,
  barkColor,
  isWinter,
  withSnowCap = false,
  children,
}) => (
  <group position={position} rotation={rotation}>
    {/* Smooth organic bark joint knuckle at exact fork point */}
    <mesh castShadow>
      <sphereGeometry args={[rBottom * 0.98, 8, 8]} />
      <meshStandardMaterial color={barkColor} roughness={0.94} />
    </mesh>
    {/* Tapered branch cylinder spanning exactly y in [0, length] */}
    <mesh position={[0, length / 2, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[rTop, rBottom, length, 9]} />
      <meshStandardMaterial color={barkColor} roughness={0.94} />
    </mesh>
    {/* Winter snow crest resting directly along the branch cylinder (zero floating!) */}
    {isWinter && withSnowCap && (
      <mesh position={[0, length * 0.54, rBottom * 0.55]}>
        <capsuleGeometry args={[Math.max(0.022, rTop * 0.85), length * 0.52, 4, 8]} />
        <meshStandardMaterial color="#f2f8fd" roughness={0.86} />
      </mesh>
    )}
    {children}
  </group>
);

/**
 * Richly Sculpted 4-Season Hierarchical Branching Storybook Tree:
 * - True parent-child skeletal hierarchy: Trunk -> 4 Primary Boughs -> 8 Secondary Forked Twigs -> Fine Tips
 * - Zero branch-trunk detachment ever (in any season or wind strength!)
 * - Calm, subtle natural breeze sway pivoted cleanly at the rooted trunk + gentle foliage breath
 * - Spring: airy sakura blossoms + fallen petals; Summer: fullest lush 14-cluster green crown;
 *   Autumn: thinning golden-maple canopy + ground leaf carpet + drifting falling leaves;
 *   Winter: 100% bare sculptural branching twigs with delicate snow crests & root snow mounds!
 */
const LiterarySeasonTree: React.FC<{
  position: [number, number, number];
  scale?: number;
  season: SeasonType;
  wind: number;
  seed?: number;
}> = ({ position, scale = 1, season, wind, seed = 0 }) => {
  const treeFlexRef = useRef<THREE.Group>(null);
  const foliageRef = useRef<THREE.Group>(null);
  const fallingLeavesRef = useRef<THREE.Group>(null);
  const colors = SEASON_PALETTES[season].foliage;
  const isWinter = season === 'winter';
  const isAutumn = season === 'autumn';
  const isSummer = season === 'summer';
  const isSpring = season === 'spring';

  const groundScatter = useMemo(() => {
    return Array.from({ length: 20 }, (_, i) => {
      const a = (i / 20) * Math.PI * 2 + seed * 1.3 + (i % 3) * 0.25;
      const r = 0.28 + ((i * 37 + Math.floor(seed * 10)) % 10) * 0.11;
      return {
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        rot: a * 1.7,
        size: 0.08 + (i % 4) * 0.025,
        colorIdx: i % 3,
      };
    });
  }, [seed]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    // Ultra-gentle, grounded breeze flex rooted cleanly at the soil (zero trunk-branch separation!)
    if (treeFlexRef.current) {
      const microFlex = (0.004 + wind * 0.018) * Math.sin(t * (1.1 + wind * 1.6) + seed);
      treeFlexRef.current.rotation.z = microFlex;
      treeFlexRef.current.rotation.x = microFlex * 0.35;
    }
    // Delicate natural rustle exclusively on the leafy canopy puffs
    if (foliageRef.current && !isWinter) {
      const rustle = (0.008 + wind * 0.028) * Math.sin(t * (1.7 + wind * 2.4) + seed + 0.8);
      foliageRef.current.rotation.z = rustle;
      foliageRef.current.rotation.y = rustle * 0.45;
    }
    if (fallingLeavesRef.current && (isAutumn || isSpring)) {
      fallingLeavesRef.current.children.forEach((leaf, idx) => {
        const cycle = (t * (0.28 + wind * 0.22) + idx * 0.17 + seed * 0.3) % 1;
        const y = 3.1 - cycle * 2.95;
        const driftX =
          Math.sin(t * 1.8 + idx * 1.4 + seed) * (0.35 + cycle * 0.55) + wind * cycle * 1.1;
        const driftZ = Math.cos(t * 1.5 + idx * 1.9 + seed) * (0.35 + cycle * 0.45);
        leaf.position.set(driftX, y, driftZ);
        leaf.rotation.set(t * 1.8 + idx, t * 2.2, t * 1.4);
      });
    }
  });

  const barkColor = isWinter ? '#4a3a32' : '#5b3f30';

  const summerCanopy: { p: [number, number, number]; r: number; c: number }[] = [
    { p: [0, 0.58, 0], r: 0.96, c: 0 },
    { p: [-0.78, 0.18, 0.36], r: 0.78, c: 1 },
    { p: [0.82, 0.24, -0.28], r: 0.8, c: 0 },
    { p: [0.18, 0.14, 0.76], r: 0.72, c: 1 },
    { p: [-0.24, 0.18, -0.76], r: 0.74, c: 2 },
    { p: [-0.62, 0.64, -0.42], r: 0.68, c: 1 },
    { p: [0.64, 0.68, 0.42], r: 0.68, c: 2 },
    { p: [0.05, 1.04, -0.12], r: 0.72, c: 1 },
    { p: [-0.98, -0.06, -0.18], r: 0.56, c: 2 },
    { p: [0.98, -0.02, 0.28], r: 0.56, c: 1 },
    { p: [0.46, 0.94, -0.32], r: 0.52, c: 0 },
    { p: [-0.44, 0.92, 0.34], r: 0.52, c: 1 },
    { p: [-0.36, -0.06, 0.78], r: 0.5, c: 0 },
    { p: [0.42, -0.04, -0.76], r: 0.52, c: 2 },
  ];

  const springCanopy: { p: [number, number, number]; r: number; c: number }[] = [
    { p: [0, 0.56, 0], r: 0.78, c: 0 },
    { p: [-0.72, 0.22, 0.30], r: 0.62, c: 1 },
    { p: [0.72, 0.26, -0.24], r: 0.64, c: 2 },
    { p: [0.16, 0.18, 0.66], r: 0.56, c: 1 },
    { p: [-0.18, 0.22, -0.66], r: 0.58, c: 0 },
    { p: [-0.46, 0.68, -0.24], r: 0.54, c: 1 },
    { p: [0.48, 0.72, 0.24], r: 0.52, c: 0 },
    { p: [0.04, 0.96, -0.06], r: 0.54, c: 1 },
    { p: [-0.84, 0.08, -0.10], r: 0.45, c: 2 },
    { p: [0.80, 0.08, 0.22], r: 0.44, c: 1 },
  ];

  const autumnCanopy: { p: [number, number, number]; r: number; c: number }[] = [
    { p: [-0.04, 0.54, 0.02], r: 0.72, c: 0 },
    { p: [-0.68, 0.22, 0.28], r: 0.56, c: 1 },
    { p: [0.70, 0.26, -0.22], r: 0.58, c: 2 },
    { p: [0.18, 0.22, 0.62], r: 0.50, c: 1 },
    { p: [-0.18, 0.26, -0.62], r: 0.52, c: 0 },
    { p: [0.38, 0.74, 0.18], r: 0.48, c: 2 },
    { p: [-0.36, 0.76, -0.18], r: 0.46, c: 1 },
    { p: [0.02, 0.92, 0.0], r: 0.46, c: 0 },
  ];

  // 4 azimuth-distributed primary boughs, each parenting 2 connected secondary twigs + fine winter tips!
  const boughConfigs = [
    { yaw: 0.35, tilt: 0.56, len: 1.12, hFrac: 0.88 },
    { yaw: 1.95, tilt: 0.58, len: 1.06, hFrac: 0.84 },
    { yaw: 3.55, tilt: 0.54, len: 1.14, hFrac: 0.9 },
    { yaw: 5.1, tilt: 0.6, len: 1.02, hFrac: 0.86 },
  ];

  return (
    <group position={position} scale={scale}>
      {/* Stone Tree Planter Ring & Seasonal Soil / Snow Mound */}
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.64, 0.68, 0.2, 16]} />
        <meshStandardMaterial color="#8c847b" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.2, 0]} receiveShadow>
        <cylinderGeometry args={[0.54, 0.54, 0.06, 16]} />
        <meshStandardMaterial color={isWinter ? '#eaf3fa' : '#574538'} roughness={0.95} />
      </mesh>

      {/* ==================== ENTIRE TREE HIERARCHY ROOTED AT SOIL (ZERO SEPARATION!) ==================== */}
      <group ref={treeFlexRef} position={[0, 0.18, 0]}>
        {/* Root Flare Buttresses */}
        {[0, 2.1, 4.2].map((ra, idx) => (
          <mesh
            key={idx}
            position={[Math.cos(ra) * 0.15, 0.14, Math.sin(ra) * 0.15]}
            rotation={[Math.sin(ra) * 0.46, 0, -Math.cos(ra) * 0.46]}
            castShadow
          >
            <cylinderGeometry args={[0.055, 0.095, 0.36, 8]} />
            <meshStandardMaterial color={barkColor} roughness={0.94} />
          </mesh>
        ))}

        {/* Lower Trunk (y: 0 -> 1.15) -> Upper Trunk (y: 1.15 -> 1.92) -> Connected Boughs & Twigs */}
        <TreeBranchNode
          length={1.15}
          rBottom={0.215}
          rTop={0.148}
          barkColor={barkColor}
          isWinter={isWinter}
          rotation={[0.02, 0, -0.03]}
        >
          <TreeBranchNode
            position={[0, 1.12, 0]}
            rotation={[-0.02, 0, 0.04]}
            length={0.78}
            rBottom={0.146}
            rTop={0.1}
            barkColor={barkColor}
            isWinter={isWinter}
          >
            {/* Central Crown Leader Spire: shown ONLY on bare Winter trees (never pokes through leafy canopies!) */}
            {isWinter && (
              <TreeBranchNode
                position={[0, 0.74, 0]}
                rotation={[0.08, 0.3, -0.06]}
                length={0.76}
                rBottom={0.072}
                rTop={0.034}
                barkColor={barkColor}
                isWinter={isWinter}
                withSnowCap
              >
                <TreeBranchNode
                  position={[0, 0.72, 0]}
                  rotation={[0.42, 0.8, 0.25]}
                  length={0.46}
                  rBottom={0.032}
                  rTop={0.014}
                  barkColor={barkColor}
                  isWinter={isWinter}
                />
                <TreeBranchNode
                  position={[0, 0.64, 0]}
                  rotation={[-0.45, -0.6, -0.28]}
                  length={0.44}
                  rBottom={0.03}
                  rTop={0.013}
                  barkColor={barkColor}
                  isWinter={isWinter}
                />
              </TreeBranchNode>
            )}

            {/* 4 Primary Boughs: full intricate branching in Winter; cleanly tucked inside foliage puffs in Spring/Summer/Autumn! */}
            {boughConfigs.map((b, idx) => (
              <group key={idx} position={[0, 0.78 * (isWinter ? b.hFrac : 0.76), 0]} rotation={[0, b.yaw, 0]}>
                <TreeBranchNode
                  rotation={[0, 0, b.tilt]}
                  length={isWinter ? b.len : b.len * 0.48}
                  rBottom={0.084}
                  rTop={isWinter ? 0.044 : 0.048}
                  barkColor={barkColor}
                  isWinter={isWinter}
                  withSnowCap
                >
                  {isWinter && (
                    <>
                      {/* Mid-bough Upward Forked Secondary Branch (Winter bare sculpture) */}
                      <TreeBranchNode
                        position={[0, b.len * 0.56, 0]}
                        rotation={[0.44, 0.3, -0.34]}
                        length={0.62}
                        rBottom={0.046}
                        rTop={0.02}
                        barkColor={barkColor}
                        isWinter={isWinter}
                        withSnowCap
                      >
                        <TreeBranchNode
                          position={[0, 0.58, 0]}
                          rotation={[0.35, 0, 0.32]}
                          length={0.34}
                          rBottom={0.019}
                          rTop={0.009}
                          barkColor={barkColor}
                          isWinter={isWinter}
                        />
                      </TreeBranchNode>
                      {/* Outer-Tip Forked Secondary Twigs (V-fork for Winter bare tree!) */}
                      <TreeBranchNode
                        position={[0, b.len * 0.96, 0]}
                        rotation={[-0.36, 0, 0.36]}
                        length={0.56}
                        rBottom={0.038}
                        rTop={0.016}
                        barkColor={barkColor}
                        isWinter={isWinter}
                        withSnowCap
                      />
                      <TreeBranchNode
                        position={[0, b.len * 0.96, 0]}
                        rotation={[0.42, 0, -0.22]}
                        length={0.52}
                        rBottom={0.036}
                        rTop={0.015}
                        barkColor={barkColor}
                        isWinter={isWinter}
                      />
                    </>
                  )}
                </TreeBranchNode>
              </group>
            ))}

            {/* Seasonal Leaf Canopy attached directly at top of trunk (ZERO leaf balls in Winter!) */}
            {!isWinter && (
              <group ref={foliageRef} position={[0, 0.65, 0]}>
                {(isSummer ? summerCanopy : isSpring ? springCanopy : autumnCanopy).map((puff, idx) => (
                  <mesh key={idx} position={puff.p} castShadow receiveShadow>
                    <sphereGeometry args={[puff.r, 14, 12]} />
                    <meshStandardMaterial color={colors[puff.c]} roughness={0.86} />
                  </mesh>
                ))}
              </group>
            )}
          </TreeBranchNode>
        </TreeBranchNode>
      </group>

      {/* ==================== GROUND FALLEN LEAVES (AUTUMN) / SAKURA PETALS (SPRING) / SNOW MOUNDS (WINTER) ==================== */}
      {(isAutumn || isSpring) && (
        <group position={[0, 0.03, 0]}>
          {groundScatter.slice(0, isAutumn ? 20 : 12).map((item, idx) => (
            <mesh
              key={idx}
              position={[item.x, item.x * item.x + item.z * item.z < 0.28 ? 0.21 : 0.012, item.z]}
              rotation={[-Math.PI / 2, 0, item.rot]}
            >
              <circleGeometry args={[item.size, 6]} />
              <meshStandardMaterial
                color={colors[item.colorIdx]}
                roughness={0.88}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
        </group>
      )}
      {isWinter && (
        <group position={[0, 0.22, 0]}>
          {[
            [-0.24, 0.03, 0.22, 0.24],
            [0.28, 0.02, -0.18, 0.22],
            [0.05, 0.04, 0.28, 0.19],
          ].map(([sx, sy, sz, sr], idx) => (
            <mesh key={idx} position={[sx, sy, sz]} scale={[1.2, 0.45, 1.1]}>
              <sphereGeometry args={[sr, 10, 8]} />
              <meshStandardMaterial color="#f2f8fd" roughness={0.86} />
            </mesh>
          ))}
        </group>
      )}

      {/* ==================== PER-TREE LIVE FALLING AUTUMN LEAVES / SPRING PETALS ==================== */}
      {(isAutumn || isSpring) && (
        <group ref={fallingLeavesRef}>
          {Array.from({ length: isAutumn ? 6 : 4 }, (_, idx) => (
            <mesh key={idx}>
              <boxGeometry args={[0.095, 0.018, 0.068]} />
              <meshStandardMaterial color={colors[idx % 3]} roughness={0.75} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};

/** Refined Literary Park Bench */
const LiteraryParkBench: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  isWinter?: boolean;
}> = ({
  position,
  rotationY = 0,
  isWinter = false,
}) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {[-0.68, 0.68].map((lx) => (
      <group key={lx} position={[lx, 0, 0]}>
        <mesh position={[0, 0.21, 0.19]} rotation={[0.08, 0, 0]} castShadow>
          <cylinderGeometry args={[0.024, 0.032, 0.42, 8]} />
          <meshStandardMaterial color="#272d38" metalness={0.62} roughness={0.38} />
        </mesh>
        <mesh position={[0, 0.42, -0.19]} rotation={[-0.14, 0, 0]} castShadow>
          <cylinderGeometry args={[0.024, 0.032, 0.86, 8]} />
          <meshStandardMaterial color="#272d38" metalness={0.62} roughness={0.38} />
        </mesh>
        <mesh position={[0, 0.39, 0]}>
          <boxGeometry args={[0.045, 0.04, 0.44]} />
          <meshStandardMaterial color="#272d38" metalness={0.62} roughness={0.38} />
        </mesh>
        <mesh position={[0, 0.56, 0.04]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.17, 0.022, 8, 16, Math.PI]} />
          <meshStandardMaterial color="#272d38" metalness={0.62} roughness={0.38} />
        </mesh>
        <mesh position={[0, 0.48, 0.21]}>
          <cylinderGeometry args={[0.018, 0.02, 0.18, 8]} />
          <meshStandardMaterial color="#272d38" metalness={0.62} roughness={0.38} />
        </mesh>
      </group>
    ))}
    {[-0.12, 0.02, 0.16].map((sz, i) => (
      <mesh key={`seat-${i}`} position={[0, 0.42, sz]} castShadow receiveShadow>
        <boxGeometry args={[1.56, 0.035, 0.1]} />
        <meshStandardMaterial color="#8f5f3e" roughness={0.78} />
      </mesh>
    ))}
    {[0.57, 0.7, 0.82].map((sy, i) => (
      <mesh key={`back-${i}`} position={[0, sy, -0.2 - i * 0.02]} rotation={[-0.16, 0, 0]} castShadow>
        <boxGeometry args={[1.56, 0.085, 0.032]} />
        <meshStandardMaterial color="#875838" roughness={0.78} />
      </mesh>
    ))}
    <mesh position={[0.38, 0.452, 0.04]} rotation={[0, 0.28, 0]} castShadow>
      <boxGeometry args={[0.2, 0.032, 0.15]} />
      <meshStandardMaterial color="#4a6c64" roughness={0.75} />
    </mesh>
    {isWinter && (
      <group>
        <mesh position={[-0.14, 0.465, 0.02]} scale={[1, 0.42, 0.9]}>
          <boxGeometry args={[1.12, 0.14, 0.38]} />
          <meshStandardMaterial color="#f6faff" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.87, -0.24]} rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.045, 1.46, 6, 10]} />
          <meshStandardMaterial color="#ffffff" roughness={0.88} />
        </mesh>
      </group>
    )}
  </group>
);

/** Clean, Properly Grounded Vintage City Bicycle (ZERO clipping!) */
const VintageCityBicycle: React.FC<{ position: [number, number, number]; rotationY?: number }> = ({
  position,
  rotationY = 0,
}) => {
  const wheelR = 0.28;
  const wheelY = wheelR + 0.025;
  const frameColor = '#669e8e';
  const leatherColor = '#7d4d2f';

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {[-0.46, 0.46].map((wx, idx) => (
        <group key={idx} position={[wx, wheelY, 0]}>
          <mesh castShadow>
            <torusGeometry args={[wheelR, 0.026, 10, 24]} />
            <meshStandardMaterial color="#242933" roughness={0.85} />
          </mesh>
          <mesh>
            <torusGeometry args={[wheelR - 0.026, 0.012, 8, 24]} />
            <meshStandardMaterial color="#cfd6e0" metalness={0.75} roughness={0.28} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.06, 10]} />
            <meshStandardMaterial color="#b8c0cc" metalness={0.7} roughness={0.3} />
          </mesh>
          {[0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4].map((a) => (
            <mesh key={a} rotation={[0, 0, a]}>
              <cylinderGeometry args={[0.004, 0.004, (wheelR - 0.03) * 2, 4]} />
              <meshStandardMaterial color="#cfd6e0" metalness={0.6} roughness={0.35} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[-0.26, 0.29, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.014, 0.014, 0.4, 8]} />
        <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.25} />
      </mesh>
      <mesh position={[-0.14, 0.54, 0]} rotation={[0, 0, 0.26]} castShadow>
        <cylinderGeometry args={[0.016, 0.016, 0.56, 8]} />
        <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.25} />
      </mesh>
      <mesh position={[-0.33, 0.49, 0]} rotation={[0, 0, -0.62]}>
        <cylinderGeometry args={[0.012, 0.012, 0.46, 8]} />
        <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.25} />
      </mesh>
      <mesh position={[0.14, 0.47, 0]} rotation={[0, 0, -0.82]} castShadow>
        <cylinderGeometry args={[0.018, 0.018, 0.55, 8]} />
        <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.25} />
      </mesh>
      <mesh position={[0.375, 0.56, 0]} rotation={[0, 0, 0.31]} castShadow>
        <cylinderGeometry args={[0.016, 0.016, 0.56, 8]} />
        <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.25} />
      </mesh>
      <mesh position={[0.28, 0.82, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.014, 0.014, 0.42, 8]} />
        <meshStandardMaterial color="#d4dce6" metalness={0.8} roughness={0.22} />
      </mesh>
      {[-0.2, 0.2].map((gz) => (
        <mesh key={gz} position={[0.28, 0.82, gz]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.019, 0.019, 0.09, 8]} />
          <meshStandardMaterial color={leatherColor} roughness={0.75} />
        </mesh>
      ))}
      <mesh position={[-0.22, 0.81, 0]} castShadow>
        <boxGeometry args={[0.2, 0.055, 0.13]} />
        <meshStandardMaterial color={leatherColor} roughness={0.72} />
      </mesh>
      <mesh position={[-0.08, 0.15, -0.09]} rotation={[0.42, 0, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 0.32, 6]} />
        <meshStandardMaterial color="#272d38" metalness={0.6} />
      </mesh>
      <group position={[0.45, 0.72, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.2, 0.18, 0.26]} />
          <meshStandardMaterial color="#c49a64" roughness={0.88} />
        </mesh>
        {[-0.06, 0, 0.06].map((fz, i) => (
          <mesh key={i} position={[0.02, 0.12, fz]}>
            <sphereGeometry args={[0.045, 8, 8]} />
            <meshStandardMaterial color={['#f4c2d0', '#fff4dc', '#d7c4ed'][i]} roughness={0.8} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/** Cute Viral Outdoor Wooden Rolling Book Cart ("流动书车") */
const RollingBookCart: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  isWinter?: boolean;
}> = ({
  position,
  rotationY = 0,
  isWinter = false,
}) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* 2 Cute Wooden Cart Wheels & Legs */}
    {[-0.36, 0.36].map((wx) => (
      <mesh key={wx} position={[wx, 0.18, 0.22]} castShadow>
        <cylinderGeometry args={[0.17, 0.17, 0.04, 16]} />
        <meshStandardMaterial color="#5c3d28" roughness={0.8} />
      </mesh>
    ))}
    {[-0.36, 0.36].map((lx) => (
      <mesh key={lx} position={[lx, 0.24, -0.22]} castShadow>
        <boxGeometry args={[0.06, 0.48, 0.06]} />
        <meshStandardMaterial color="#5c3d28" roughness={0.8} />
      </mesh>
    ))}
    {/* Cart Wooden Crate Box */}
    <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.08, 0.38, 0.58]} />
      <meshStandardMaterial color="#9e6d47" roughness={0.78} />
    </mesh>
    {/* Rows of Colorful Books inside Cart */}
    {Array.from({ length: 10 }, (_, i) => (
      <mesh key={i} position={[-0.4 + i * 0.09, 0.82, 0]} rotation={[0, 0, (i % 3 - 1) * 0.05]} castShadow>
        <boxGeometry args={[0.065, 0.24 + (i % 3) * 0.03, 0.18]} />
        <meshStandardMaterial
          color={['#4e6d82', '#9c5c4b', '#5a7d65', '#c2944f', '#6b567a'][i % 5]}
          roughness={0.82}
        />
      </mesh>
    ))}
    {/* Cute Striped Mini Canopy over Book Cart */}
    <mesh position={[0, 1.38, 0]} rotation={[0.14, 0, 0]} castShadow>
      <boxGeometry args={[1.18, 0.05, 0.72]} />
      <meshStandardMaterial color="#5d7a6c" roughness={0.88} />
    </mesh>
    {isWinter && (
      <mesh position={[0, 1.44, 0]} rotation={[0.14, 0, 0]} castShadow>
        <boxGeometry args={[1.22, 0.09, 0.76]} />
        <meshStandardMaterial color="#f6faff" roughness={0.88} />
      </mesh>
    )}
    {[-0.5, 0.5].map((px) => (
      <mesh key={px} position={[px, 1.0, -0.24]}>
        <cylinderGeometry args={[0.02, 0.02, 0.76, 8]} />
        <meshStandardMaterial color="#5c3d28" />
      </mesh>
    ))}
  </group>
);

/** Designer Outdoor Patio Café Table with Striped Umbrella */
const UmbrellaPatioTable: React.FC<{
  position: [number, number, number];
  lightsOn: boolean;
  isWinter?: boolean;
}> = ({ position, lightsOn, isWinter = false }) => (
  <group position={position}>
    <mesh position={[0, 0.66, 0]} castShadow>
      <cylinderGeometry args={[0.48, 0.48, 0.055, 20]} />
      <meshStandardMaterial color="#f2e8d6" roughness={0.55} />
    </mesh>
    <mesh position={[0, 0.33, 0]}>
      <cylinderGeometry args={[0.045, 0.065, 0.66, 10]} />
      <meshStandardMaterial color="#2c323d" metalness={0.5} roughness={0.45} />
    </mesh>
    {/* Tall Wooden Umbrella Pole & Stylish Cream-Sage Umbrella */}
    <mesh position={[0, 1.48, 0]} castShadow>
      <cylinderGeometry args={[0.026, 0.03, 2.25, 10]} />
      <meshStandardMaterial color="#8c6040" roughness={0.78} />
    </mesh>
    <mesh position={[0, 2.52, 0]} castShadow>
      <coneGeometry args={[1.28, 0.42, 10]} />
      <meshStandardMaterial color={isWinter ? '#f5faff' : '#f0e6d5'} roughness={0.9} />
    </mesh>
    {isWinter && (
      <mesh position={[0, 2.58, 0]} castShadow>
        <coneGeometry args={[1.31, 0.44, 10]} />
        <meshStandardMaterial color="#ffffff" roughness={0.86} />
      </mesh>
    )}
    <mesh position={[0, 2.75, 0]}>
      <sphereGeometry args={[0.05, 8, 8]} />
      <meshStandardMaterial color="#cfa763" metalness={0.7} />
    </mesh>
    {/* Tiny Glowing Glass Candle on Table */}
    <mesh position={[0.18, 0.74, 0.1]}>
      <cylinderGeometry args={[0.042, 0.038, 0.095, 10]} />
      <meshStandardMaterial
        color="#fff2cc"
        emissive="#ffbb55"
        emissiveIntensity={lightsOn ? 2.4 : 0.1}
        toneMapped={!lightsOn}
      />
    </mesh>
    {[-0.66, 0.66].map((cz) => (
      <group key={cz} position={[0, 0, cz]}>
        <mesh position={[0, 0.4, 0]} castShadow>
          <cylinderGeometry args={[0.19, 0.19, 0.045, 12]} />
          <meshStandardMaterial color="#9c6c46" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.03, 0.04, 0.4, 8]} />
          <meshStandardMaterial color="#2c323d" metalness={0.5} />
        </mesh>
        <mesh position={[0, 0.6, cz > 0 ? 0.17 : -0.17]}>
          <boxGeometry args={[0.28, 0.36, 0.035]} />
          <meshStandardMaterial color="#8c5f40" roughness={0.8} />
        </mesh>
      </group>
    ))}
  </group>
);

const AntiqueStreetLamp: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  lightsOn: boolean;
  isWinter: boolean;
}> = ({ position, rotationY = 0, lightsOn, isWinter }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 0.22, 0]} castShadow>
      <cylinderGeometry args={[0.12, 0.18, 0.44, 12]} />
      <meshStandardMaterial color="#272c36" metalness={0.55} roughness={0.45} />
    </mesh>
    <mesh position={[0, 0.48, 0]}>
      <sphereGeometry args={[0.11, 12, 10]} />
      <meshStandardMaterial color="#343b48" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[0, 2.15, 0]} castShadow>
      <cylinderGeometry args={[0.042, 0.07, 3.5, 12]} />
      <meshStandardMaterial color="#272c36" metalness={0.6} roughness={0.42} />
    </mesh>
    <mesh position={[0.25, 3.88, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.028, 0.034, 0.52, 8]} />
      <meshStandardMaterial color="#272c36" metalness={0.6} roughness={0.42} />
    </mesh>
    <group position={[0.48, 3.64, 0]}>
      <mesh position={[0, 0.22, 0]}>
        <coneGeometry args={[0.22, 0.18, 6]} />
        <meshStandardMaterial color={isWinter ? '#eef6fc' : '#242933'} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.34, 0]}>
        <sphereGeometry args={[0.038, 8, 8]} />
        <meshStandardMaterial color="#c9a55e" metalness={0.75} roughness={0.3} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.14, 0.11, 0.28, 6]} />
        <meshStandardMaterial
          color={lightsOn ? '#fff2cc' : '#dce4ee'}
          emissive={lightsOn ? '#ffbe66' : '#000000'}
          emissiveIntensity={lightsOn ? 2.5 : 0}
          toneMapped={!lightsOn}
        />
      </mesh>
      <mesh position={[0, -0.16, 0]}>
        <cylinderGeometry args={[0.12, 0.04, 0.08, 6]} />
        <meshStandardMaterial color="#242933" metalness={0.6} roughness={0.45} />
      </mesh>
      {lightsOn && (
        <pointLight position={[0, -0.1, 0]} color="#ffc470" intensity={7.5} distance={13} decay={2} />
      )}
    </group>
  </group>
);

const WeatherAndSeasonParticles: React.FC<{
  weather: WeatherType;
  season: SeasonType;
  wind: number;
  nightFactor: number;
}> = ({ weather, season, wind, nightFactor }) => {
  const { camera } = useThree();
  const rainRef = useRef<THREE.InstancedMesh>(null);
  const flakeRef = useRef<THREE.InstancedMesh>(null);
  const seasonRef = useRef<THREE.InstancedMesh>(null);

  const rainCount = 300;
  const snowCount = 520;
  const seasonCount = 220;

  const rainSeeds = useMemo(
    () =>
      Array.from({ length: rainCount }, () => ({
        x: (Math.random() - 0.5) * 38,
        y: Math.random() * 16,
        z: (Math.random() - 0.5) * 38,
        speed: 10.5 + Math.random() * 4.5,
      })),
    []
  );
  const snowSeeds = useMemo(
    () =>
      Array.from({ length: snowCount }, () => ({
        x: (Math.random() - 0.5) * 38,
        y: Math.random() * 16,
        z: (Math.random() - 0.5) * 38,
        speed: 0.95 + Math.random() * 1.05,
        phase: Math.random() * Math.PI * 2,
        size: 0.046 + Math.random() * 0.048,
      })),
    []
  );
  const seasonSeeds = useMemo(
    () =>
      Array.from({ length: seasonCount }, () => ({
        x: (Math.random() - 0.5) * 32,
        y: 0.6 + Math.random() * 10,
        z: (Math.random() - 0.5) * 32,
        speed: 0.48 + Math.random() * 0.62,
        phase: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 2.5,
      })),
    []
  );

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpVec = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();

    if (rainRef.current && weather === 'rain') {
      const slant = 0.07 + wind * 0.38;
      for (let i = 0; i < rainCount; i++) {
        const p = rainSeeds[i];
        p.y -= p.speed * delta;
        p.x += (1.0 + wind * 6.0) * delta;
        if (p.y < 0.08) {
          p.y = 15 + Math.random() * 2;
          p.x = (Math.random() - 0.5) * 38;
        }
        if (p.x > 19) p.x = -19;
        tmpVec.set(p.x, p.y, p.z);
        // Strictly outside the enlarged 9.6x8.2 building!
        const insideShop = Math.abs(p.x) < 5.4 && Math.abs(p.z) < 4.8 && p.y < 8.4;
        const tooCloseToCam = tmpVec.distanceTo(camera.position) < 3.6;
        dummy.position.copy(tmpVec);
        dummy.rotation.set(0, 0, -slant);
        dummy.scale.setScalar(insideShop || tooCloseToCam ? 0 : 1);
        dummy.updateMatrix();
        rainRef.current.setMatrixAt(i, dummy.matrix);
      }
      rainRef.current.instanceMatrix.needsUpdate = true;
    }

    if (flakeRef.current && weather === 'snow') {
      for (let i = 0; i < snowCount; i++) {
        const p = snowSeeds[i];
        p.y -= p.speed * delta;
        p.x += (Math.sin(t + p.phase) * 0.35 + wind * 2.5) * delta;
        if (p.y < 0.08) {
          p.y = 15 + Math.random() * 2;
          p.x = (Math.random() - 0.5) * 38;
        }
        if (p.x > 19) p.x = -19;
        tmpVec.set(p.x, p.y, p.z);
        const insideShop = Math.abs(p.x) < 5.4 && Math.abs(p.z) < 4.8 && p.y < 8.4;
        const tooCloseToCam = tmpVec.distanceTo(camera.position) < 3.2;
        dummy.position.copy(tmpVec);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(insideShop || tooCloseToCam ? 0 : p.size);
        dummy.updateMatrix();
        flakeRef.current.setMatrixAt(i, dummy.matrix);
      }
      flakeRef.current.instanceMatrix.needsUpdate = true;
    }

    const showSeasonParticles =
      season === 'spring' || season === 'autumn' || (season === 'summer' && nightFactor > 0.3);
    if (seasonRef.current && showSeasonParticles) {
      for (let i = 0; i < seasonCount; i++) {
        const p = seasonSeeds[i];
        if (season === 'summer') {
          const fx = p.x * 0.72 + Math.sin(t * 0.55 + p.phase) * 0.85;
          const fy = 0.65 + (i % 6) * 0.45 + Math.sin(t * 1.3 + p.phase) * 0.3;
          const fz = p.z * 0.72 + Math.cos(t * 0.5 + p.phase) * 0.85;
          const inside = Math.abs(fx) < 5.2 && Math.abs(fz) < 4.6;
          const pulse = inside ? 0 : 0.032 + 0.025 * Math.max(0, Math.sin(t * 2.4 + p.phase * 2));
          dummy.position.set(fx, fy, fz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(pulse);
        } else {
          p.y -= p.speed * (0.65 + wind * 0.55) * delta;
          p.x += (Math.sin(t * 1.2 + p.phase) * 0.55 + 0.45 + wind * 3.0) * delta;
          if (p.y < 0.14) {
            p.y = 9.5 + Math.random() * 3;
            p.x = (Math.random() - 0.5) * 32;
          }
          if (p.x > 16) p.x = -16;
          const inside = Math.abs(p.x) < 5.3 && Math.abs(p.z) < 4.7 && p.y < 8.2;
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(t * p.rotSpeed, t * 1.1 + p.phase, t * 0.8);
          dummy.scale.set(inside ? 0 : 0.085, inside ? 0 : 0.018, inside ? 0 : 0.06);
        }
        dummy.updateMatrix();
        seasonRef.current.setMatrixAt(i, dummy.matrix);
      }
      seasonRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const showSeasonParticles =
    season === 'spring' || season === 'autumn' || (season === 'summer' && nightFactor > 0.3);

  return (
    <group>
      {weather === 'rain' && (
        <instancedMesh ref={rainRef} args={[undefined, undefined, rainCount]}>
          <cylinderGeometry args={[0.006, 0.006, 0.46, 4]} />
          <meshBasicMaterial color="#bfd9fa" transparent opacity={0.36} />
        </instancedMesh>
      )}
      {weather === 'snow' && (
        <instancedMesh ref={flakeRef} args={[undefined, undefined, snowCount]}>
          <icosahedronGeometry args={[1, 0]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.82} />
        </instancedMesh>
      )}
      {showSeasonParticles && (
        <instancedMesh ref={seasonRef} args={[undefined, undefined, seasonCount]}>
          {season === 'summer' ? (
            <sphereGeometry args={[1, 6, 6]} />
          ) : (
            <boxGeometry args={[1, 1, 1]} />
          )}
          <meshBasicMaterial
            color={SEASON_PALETTES[season].particle}
            transparent
            opacity={season === 'summer' ? 0.92 : 0.84}
            toneMapped={season !== 'summer'}
          />
        </instancedMesh>
      )}
    </group>
  );
};

const SurroundingRoads: React.FC<{
  isRain: boolean;
  isWinter: boolean;
  daylight: number;
  season: SeasonType;
}> = ({ isRain, isWinter, daylight, season }) => {
  const roadColor = useMemo(() => {
    if (isWinter) return new THREE.Color('#4a5b6e').lerp(new THREE.Color('#7c90a6'), daylight * 0.65).getStyle();
    if (isRain) return new THREE.Color('#151c29').lerp(new THREE.Color('#303a4a'), daylight * 0.65).getStyle();
    return new THREE.Color('#232a36').lerp(new THREE.Color('#4d5563'), daylight).getStyle();
  }, [isRain, isWinter, daylight]);

  const outerTownGround = useMemo(() => {
    if (isWinter) {
      return new THREE.Color('#7a92ab').lerp(new THREE.Color('#eef6fe'), daylight).getStyle();
    }
    const dayPark =
      season === 'spring'
        ? '#7ca37c'
        : season === 'summer'
          ? '#6f966e'
          : '#9e8f70';
    return new THREE.Color('#161e2b').lerp(new THREE.Color(dayPark), daylight * (isRain ? 0.55 : 0.95)).getStyle();
  }, [isRain, isWinter, daylight, season]);

  const sidewalkColor = useMemo(() => {
    if (isWinter) return new THREE.Color('#a4bad0').lerp(new THREE.Color('#f2f8fe'), 0.45 + daylight * 0.55).getStyle();
    return new THREE.Color('#39404d').lerp(new THREE.Color('#8c8880'), daylight * (isRain ? 0.55 : 0.92)).getStyle();
  }, [isRain, isWinter, daylight]);

  const lineColor = '#ede2bf';

  return (
    <group>
      {/* Sunlit / Night Outer Neighborhood Park & Town Ground Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[170, 170]} />
        <meshStandardMaterial color={outerTownGround} roughness={0.95} />
      </mesh>
      {/* Crisp 4-Sided Asphalt Crossroads Deck surrounding the Hero Island */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[36, 35]} />
        <meshStandardMaterial
          color={roadColor}
          roughness={isRain ? 0.14 : 0.86}
          metalness={isRain ? 0.42 : 0.04}
        />
      </mesh>
      {[-14, -10, -6, -2, 2, 6, 10, 14].map((x) => (
        <React.Fragment key={`hz-${x}`}>
          {x !== 2 && (
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.012, 10.4]}>
              <planeGeometry args={[2.2, 0.16]} />
              <meshStandardMaterial color={lineColor} transparent opacity={0.62} roughness={0.6} />
            </mesh>
          )}
          {x !== -2 && (
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.012, -10.2]}>
              <planeGeometry args={[2.2, 0.16]} />
              <meshStandardMaterial color={lineColor} transparent opacity={0.62} roughness={0.6} />
            </mesh>
          )}
        </React.Fragment>
      ))}
      {[-12, -8, -4, 0, 4, 8, 12].map((z) => (
        <React.Fragment key={`vt-${z}`}>
          {z !== 4 && (
            <>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[11.4, 0.012, z]}>
                <planeGeometry args={[0.16, 2.2]} />
                <meshStandardMaterial color={lineColor} transparent opacity={0.62} roughness={0.6} />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-11.4, 0.012, z]}>
                <planeGeometry args={[0.16, 2.2]} />
                <meshStandardMaterial color={lineColor} transparent opacity={0.62} roughness={0.6} />
              </mesh>
            </>
          )}
        </React.Fragment>
      ))}
      {/* South & North Road Zebra Crossings (curb-to-curb along Z; bars parallel to East-West traffic!) */}
      {[8.05, 8.95, 9.85, 10.75, 11.65, 12.55, 13.45].map((cz) => (
        <mesh key={`cw-s-${cz}`} rotation={[-Math.PI / 2, 0, 0]} position={[2.8, 0.014, cz]}>
          <planeGeometry args={[2.4, 0.46]} />
          <meshStandardMaterial color="#e8e4da" transparent opacity={0.68} roughness={0.7} />
        </mesh>
      ))}
      {[-7.95, -8.85, -9.75, -10.65, -11.55, -12.45, -13.35].map((cz) => (
        <mesh key={`cw-n-${cz}`} rotation={[-Math.PI / 2, 0, 0]} position={[-2.4, 0.014, cz]}>
          <planeGeometry args={[2.4, 0.46]} />
          <meshStandardMaterial color="#e8e4da" transparent opacity={0.62} roughness={0.7} />
        </mesh>
      ))}
      {/* East & West Road Zebra Crossings (curb-to-curb along X; bars parallel to North-South traffic!) */}
      {[9.1, 10.0, 10.9, 11.8, 12.7, 13.6, 14.5].map((cx) => (
        <React.Fragment key={`cw-ew-${cx}`}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0.014, 3.4]}>
            <planeGeometry args={[0.46, 2.4]} />
            <meshStandardMaterial color="#e8e4da" transparent opacity={0.68} roughness={0.7} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-cx, 0.014, 3.4]}>
            <planeGeometry args={[0.46, 2.4]} />
            <meshStandardMaterial color="#e8e4da" transparent opacity={0.62} roughness={0.7} />
          </mesh>
        </React.Fragment>
      ))}
      {/* Intersection Asphalt Stop Lines near the 4 Traffic Lights */}
      {[
        { pos: [11.4, 0.014, 13.4] as [number, number, number], size: [4.6, 0.28] as [number, number] },
        { pos: [-11.4, 0.014, -13.2] as [number, number, number], size: [4.6, 0.28] as [number, number] },
        { pos: [14.2, 0.014, -10.2] as [number, number, number], size: [0.28, 4.6] as [number, number] },
        { pos: [-14.2, 0.014, 10.4] as [number, number, number], size: [0.28, 4.6] as [number, number] },
      ].map((bar, idx) => (
        <mesh key={`stop-${idx}`} rotation={[-Math.PI / 2, 0, 0]} position={bar.pos}>
          <planeGeometry args={bar.size} />
          <meshStandardMaterial color="#f0ece0" transparent opacity={0.68} roughness={0.65} />
        </mesh>
      ))}
      {[
        { pos: [0, 0.06, -17.4] as [number, number, number], size: [42, 0.12, 6.2] as [number, number, number] },
        { pos: [0, 0.06, 17.6] as [number, number, number], size: [42, 0.12, 6.2] as [number, number, number] },
        { pos: [-18.6, 0.06, 0] as [number, number, number], size: [6.2, 0.12, 30] as [number, number, number] },
        { pos: [18.6, 0.06, 0] as [number, number, number], size: [6.2, 0.12, 30] as [number, number, number] },
      ].map((slab, idx) => (
        <group key={idx}>
          <mesh position={slab.pos} receiveShadow>
            <boxGeometry args={slab.size} />
            <meshStandardMaterial color={sidewalkColor} roughness={isRain ? 0.34 : 0.9} />
          </mesh>
          {isWinter && (
            <mesh position={[slab.pos[0], 0.135, slab.pos[2]]} receiveShadow>
              <boxGeometry args={[slab.size[0] - 0.18, 0.055, slab.size[2] - 0.18]} />
              <meshStandardMaterial color="#f4f9fe" roughness={0.88} />
            </mesh>
          )}
        </group>
      ))}
      {/* Crisp Winter Curbside Snow Banks Lining Both Sides of the 4 Surrounding Streets */}
      {isWinter && (
        <group>
          {[
            [0, 0.06, -14.25, 36, 0.52],
            [0, 0.06, 14.45, 36, 0.52],
            [-15.45, 0.06, 0, 0.52, 28],
            [15.45, 0.06, 0, 0.52, 28],
          ].map(([x, y, z, sx, sz], i) => (
            <mesh key={`curb-snow-${i}`} position={[x, y, z]} receiveShadow>
              <boxGeometry args={[sx, 0.12, sz]} />
              <meshStandardMaterial color="#eef6fd" roughness={0.9} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};

export const EnvironmentWorld: React.FC = () => {
  const timeOfDay = useNookStore((s) => s.timeOfDay);
  const autoTimeCycle = useNookStore((s) => s.autoTimeCycle);
  const season = useNookStore((s) => s.season);
  const weather = useNookStore((s) => s.weather);
  const windStrength = useNookStore((s) => s.windStrength);
  const setTimeOfDay = useNookStore((s) => s.setTimeOfDay);

  useFrame((_, delta) => {
    if (autoTimeCycle) {
      setTimeOfDay(timeOfDay + delta * 0.45);
    }
  });

  const params = useMemo(
    () => computeDaylightParams(timeOfDay, weather),
    [timeOfDay, weather]
  );

  const isRain = weather === 'rain';
  const isWinter = season === 'winter';
  const paverTex = useMemo(() => createSidewalkPaverTexture(isWinter), [isWinter]);
  useEffect(() => () => paverTex.dispose(), [paverTex]);

  return (
    <group>
      <SkyDome topColor={params.skyTop} horizonColor={params.skyHorizon} />
      {/* Crystal-clear distant fog on sunny days (58..155) vs cozy misty haze on rain/snow (24..68)! */}
      <fog
        attach="fog"
        args={[
          params.skyHorizon.getStyle(),
          weather === 'clear' ? 58 : 24,
          weather === 'clear' ? 155 : 68,
        ]}
      />

      {params.nightFactor > 0.25 && weather === 'clear' && (
        <Stars radius={68} depth={22} count={2000} factor={3.2} saturation={0.2} fade speed={0.35} />
      )}

      {params.sunPos.y > -4 && (
        <group position={params.sunPos}>
          <mesh>
            <sphereGeometry args={[2.15, 22, 22]} />
            <meshBasicMaterial color={params.sunColor} toneMapped={false} />
          </mesh>
          {weather === 'clear' && (
            <mesh>
              <sphereGeometry args={[3.4, 18, 18]} />
              <meshBasicMaterial
                color={params.sunColor}
                transparent
                opacity={0.22}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          )}
        </group>
      )}
      {params.moonPos.y > -2 && params.nightFactor > 0.2 && (
        <mesh position={params.moonPos}>
          <sphereGeometry args={[1.45, 20, 20]} />
          <meshBasicMaterial color="#fff3cf" toneMapped={false} />
        </mesh>
      )}

      <CartoonClouds daylight={params.daylight} weather={weather} wind={windStrength} />

      <hemisphereLight
        args={[
          weather === 'clear' && params.daylight > 0.3 ? '#d6f2ff' : params.skyHorizon.getStyle(),
          isWinter ? '#788ea6' : params.daylight > 0.3 ? '#a6967e' : '#242236',
          weather === 'clear'
            ? 0.56 + params.daylight * 0.94
            : 0.38 + params.daylight * 0.52,
        ]}
      />
      <directionalLight
        position={params.sunPos.y > 0.5 ? params.sunPos : params.moonPos}
        color={params.sunPos.y > 0.5 ? params.sunColor : '#94b5e8'}
        intensity={params.sunPos.y > 0.5 ? params.sunIntensity : params.moonIntensity}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-bias={-0.0004}
      />

      <SurroundingRoads
        isRain={isRain}
        isWinter={isWinter}
        daylight={params.daylight}
        season={season}
      />

      {/* ==================== EXPANDED SOLITARY STONE PLAZA ISLAND (16.4m × 14.2m) ==================== */}
      <mesh position={[0, 0.08, 0.05]} receiveShadow>
        <boxGeometry args={[16.6, 0.16, 14.4]} />
        <meshStandardMaterial color={isWinter ? '#b6c7d6' : '#57534f'} roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.165, 0.05]} receiveShadow>
        <boxGeometry args={[16.2, 0.04, 14.0]} />
        <meshStandardMaterial
          map={paverTex}
          roughness={isRain ? 0.28 : 0.88}
          metalness={isRain ? 0.22 : 0.02}
        />
      </mesh>
      {/* Soft Thick Snow Layer Blanket over Winter Plaza Rim & Stone Bollards */}
      {isWinter && (
        <group>
          {/* Snowy border ridges framing all 4 edges of the bookstore plaza island */}
          <mesh position={[0, 0.195, 6.92]} receiveShadow>
            <boxGeometry args={[15.8, 0.05, 0.56]} />
            <meshStandardMaterial color="#f5faff" roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.195, -6.82]} receiveShadow>
            <boxGeometry args={[15.8, 0.05, 0.56]} />
            <meshStandardMaterial color="#f5faff" roughness={0.88} />
          </mesh>
          <mesh position={[-7.92, 0.195, 0.05]} receiveShadow>
            <boxGeometry args={[0.56, 0.05, 13.8]} />
            <meshStandardMaterial color="#f5faff" roughness={0.88} />
          </mesh>
          <mesh position={[7.92, 0.195, 0.05]} receiveShadow>
            <boxGeometry args={[0.56, 0.05, 13.8]} />
            <meshStandardMaterial color="#f5faff" roughness={0.88} />
          </mesh>
        </group>
      )}
      {[
        [-7.85, 6.7],
        [7.85, 6.7],
        [-7.85, -6.6],
        [7.85, -6.6],
      ].map(([bx, bz], idx) => (
        <group key={idx} position={[bx, 0.36, bz]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.1, 0.12, 0.42, 10]} />
            <meshStandardMaterial color="#3c424f" metalness={0.45} roughness={0.5} />
          </mesh>
          {isWinter && (
            <mesh position={[0, 0.22, 0]} scale={[1.15, 0.65, 1.15]}>
              <sphereGeometry args={[0.11, 10, 8]} />
              <meshStandardMaterial color="#f8fbff" roughness={0.86} />
            </mesh>
          )}
        </group>
      ))}

      {/* Seasonal Botanical Lawn Strip tucked along West side */}
      <mesh position={[-6.85, 0.195, -0.75]} receiveShadow>
        <boxGeometry args={[2.1, isWinter ? 0.14 : 0.06, 8.2]} />
        <meshStandardMaterial color={isWinter ? '#f4f9fe' : SEASON_PALETTES[season].grass} roughness={0.92} />
      </mesh>

      {/* Antique Streetlamps cleanly placed on all 4 far outer corners */}
      <AntiqueStreetLamp
        position={[7.5, 0.185, 5.85]}
        rotationY={Math.PI * 0.85}
        lightsOn={params.lightsOn}
        isWinter={isWinter}
      />
      <AntiqueStreetLamp
        position={[-7.45, 0.185, 6.2]}
        rotationY={Math.PI * 0.22}
        lightsOn={params.lightsOn}
        isWinter={isWinter}
      />
      <AntiqueStreetLamp
        position={[7.4, 0.185, -5.85]}
        rotationY={-Math.PI * 0.75}
        lightsOn={params.lightsOn}
        isWinter={isWinter}
      />
      <AntiqueStreetLamp
        position={[-7.45, 0.185, -5.85]}
        rotationY={-Math.PI * 0.25}
        lightsOn={params.lightsOn}
        isWinter={isWinter}
      />

      {/* Refined Wrought-Iron & Cedar Literary Park Bench */}
      <LiteraryParkBench position={[-3.35, 0.185, 5.85]} rotationY={0} isWinter={isWinter} />

      {/* Cute Viral Outdoor Wooden Rolling Book Cart ("流动书车" clear of take-out bar stools!) */}
      <RollingBookCart position={[-0.35, 0.185, 5.75]} rotationY={-0.14} isWinter={isWinter} />

      {/* Clean, Properly Grounded Vintage City Bicycle on Flat Stone Plaza */}
      <VintageCityBicycle position={[-5.95, 0.185, 5.15]} rotationY={0.48} />

      {/* Retro Olive-Green Literary Postbox */}
      <group position={[6.1, 0.185, 3.6]}>
        <mesh position={[0, 0.48, 0]} castShadow>
          <cylinderGeometry args={[0.19, 0.21, 0.96, 14]} />
          <meshStandardMaterial color="#3c6655" roughness={0.5} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.98, 0]} castShadow>
          <sphereGeometry args={[0.2, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={isWinter ? '#eef6fc' : '#355c4c'} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.72, 0.19]}>
          <boxGeometry args={[0.21, 0.038, 0.03]} />
          <meshStandardMaterial color="#1a1f24" />
        </mesh>
      </group>

      {/* Designer Patio Umbrella Café Terrace on East Courtyard */}
      <UmbrellaPatioTable position={[6.35, 0.185, 0.75]} lightsOn={params.lightsOn} isWinter={isWinter} />

      {/* Graceful Detailed 4-Season Branching Trees on Bookstore Island & Far Sidewalks */}
      <LiterarySeasonTree position={[-7.05, 0.185, 1.95]} scale={1.08} season={season} wind={windStrength} seed={1} />
      <LiterarySeasonTree position={[-6.95, 0.185, -3.9]} scale={0.96} season={season} wind={windStrength} seed={2.5} />
      <LiterarySeasonTree position={[6.85, 0.185, -3.9]} scale={1.02} season={season} wind={windStrength} seed={4.2} />

      {/* Outer Opposite-Street Seasonal Trees framing the neighborhood shops & bus stop */}
      <LiterarySeasonTree position={[16.2, 0.12, -12.4]} scale={1.02} season={season} wind={windStrength} seed={5.4} />
      <LiterarySeasonTree position={[17.8, 0.12, 12.2]} scale={1.06} season={season} wind={windStrength} seed={6.8} />
      <LiterarySeasonTree position={[-12.2, 0.12, 16.5]} scale={1.04} season={season} wind={windStrength} seed={7.7} />
      <LiterarySeasonTree position={[11.4, 0.12, 16.6]} scale={0.98} season={season} wind={windStrength} seed={8.6} />
      <LiterarySeasonTree position={[-16.4, 0.12, 9.2]} scale={1.05} season={season} wind={windStrength} seed={9.3} />
      <LiterarySeasonTree position={[-11.8, 0.12, -16.4]} scale={1.0} season={season} wind={windStrength} seed={10.1} />
      <LiterarySeasonTree position={[11.8, 0.12, -16.4]} scale={1.04} season={season} wind={windStrength} seed={11.4} />

      {/* Rich 4-Season Dedicated World Props (Winter Snowman & Pine, Spring Pinwheel/Butterflies, Summer Hydrangeas, Autumn Pumpkins & Leaf Piles) */}
      <SeasonalWorldDecor
        season={season}
        wind={windStrength}
        lightsOn={params.lightsOn}
        daylight={params.daylight}
      />

      {/* Lively Opposite-Street Neighborhood (Traffic Lights, Far Streetlamps, 4 Corner Shops, Bus Stop, Vending Machines!) */}
      <OppositeStreetScene lightsOn={params.lightsOn} season={season} wind={windStrength} />

      <DistantCitySkyline lightsOn={params.lightsOn} daylight={params.daylight} />
      <WeatherAndSeasonParticles
        weather={weather}
        season={season}
        wind={windStrength}
        nightFactor={params.nightFactor}
      />
    </group>
  );
};
