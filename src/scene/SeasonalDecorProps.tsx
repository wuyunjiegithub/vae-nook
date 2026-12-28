import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SeasonType } from '../types/archive';

/**
 * Adorable Q-Version Winter Snowman (大雪人) with carrot nose, coal smile,
 * striped crimson knitted scarf, tilted pom-pom knit beanie, twig arms, and belly buttons!
 */
const CuteWinterSnowman: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
}> = ({ position, rotationY = 0, scale = 1 }) => {
  const scarfTailRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (scarfTailRef.current) {
      scarfTailRef.current.rotation.z = -0.25 + Math.sin(clock.getElapsedTime() * 2.4) * 0.09;
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Soft Snow Base Mound */}
      <mesh position={[0, 0.05, 0]} scale={[1.25, 0.35, 1.25]} receiveShadow>
        <sphereGeometry args={[0.62, 16, 10]} />
        <meshStandardMaterial color="#edf5fc" roughness={0.9} />
      </mesh>
      {/* Plump Bottom Snowball */}
      <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.48, 20, 18]} />
        <meshStandardMaterial color="#f6fbff" roughness={0.86} />
      </mesh>
      {/* Middle Belly Snowball */}
      <mesh position={[0, 0.98, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.36, 18, 16]} />
        <meshStandardMaterial color="#f6fbff" roughness={0.86} />
      </mesh>
      {/* 3 Glossy Coal Belly Buttons */}
      {[0.82, 0.98, 1.13].map((by, idx) => (
        <mesh key={idx} position={[0, by, 0.345 - idx * 0.015]}>
          <sphereGeometry args={[0.034, 8, 8]} />
          <meshStandardMaterial color="#21252e" roughness={0.4} />
        </mesh>
      ))}
      {/* Cute Forked Twig Arms waving cheerfully */}
      {[-1, 1].map((side) => (
        <group
          key={side}
          position={[side * 0.34, 1.04, 0.04]}
          rotation={[0, 0, side * -0.58]}
        >
          <mesh position={[0, 0.24, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.026, 0.52, 7]} />
            <meshStandardMaterial color="#593c2c" roughness={0.94} />
          </mesh>
          <mesh position={[side * 0.08, 0.44, 0]} rotation={[0, 0, side * -0.55]}>
            <cylinderGeometry args={[0.011, 0.016, 0.18, 6]} />
            <meshStandardMaterial color="#593c2c" roughness={0.94} />
          </mesh>
          <mesh position={[side * -0.05, 0.46, 0.04]} rotation={[0.3, 0, side * 0.45]}>
            <cylinderGeometry args={[0.01, 0.015, 0.16, 6]} />
            <meshStandardMaterial color="#593c2c" roughness={0.94} />
          </mesh>
        </group>
      ))}

      {/* Cozy Crimson Knit Striped Scarf around Neck */}
      <mesh position={[0, 1.28, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.25, 0.068, 10, 20]} />
        <meshStandardMaterial color="#c9403c" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.28, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.252, 0.024, 8, 20]} />
        <meshStandardMaterial color="#f5e6cc" roughness={0.9} />
      </mesh>
      {/* Fluttering Scarf Tail */}
      <mesh ref={scarfTailRef} position={[0.24, 1.05, 0.22]} rotation={[0.15, 0.2, -0.25]} castShadow>
        <boxGeometry args={[0.12, 0.38, 0.045]} />
        <meshStandardMaterial color="#c9403c" roughness={0.9} />
      </mesh>

      {/* Cute Snowman Head */}
      <group position={[0, 1.52, 0]}>
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[0.28, 18, 16]} />
          <meshStandardMaterial color="#f7fbff" roughness={0.85} />
        </mesh>
        {/* Bright Orange Carrot Nose */}
        <mesh position={[0, -0.01, 0.32]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <coneGeometry args={[0.044, 0.22, 10]} />
          <meshStandardMaterial color="#f27a24" roughness={0.65} />
        </mesh>
        {/* Glossy Coal Eyes + Tiny White Catchlights */}
        {[-0.095, 0.095].map((ex, i) => (
          <group key={i} position={[ex, 0.06, 0.255]}>
            <mesh>
              <sphereGeometry args={[0.032, 10, 10]} />
              <meshStandardMaterial color="#191d24" roughness={0.2} />
            </mesh>
            <mesh position={[0.01, 0.012, 0.026]}>
              <sphereGeometry args={[0.009, 6, 6]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </group>
        ))}
        {/* Rosy Winter Cheeks */}
        {[-0.145, 0.145].map((cx) => (
          <mesh key={cx} position={[cx, -0.025, 0.232]}>
            <sphereGeometry args={[0.032, 8, 8]} />
            <meshStandardMaterial color="#f598a4" transparent opacity={0.55} />
          </mesh>
        ))}
        {/* Cheerful Dotted Coal Smile */}
        {[-0.08, -0.042, 0, 0.042, 0.08].map((mx, i) => (
          <mesh key={i} position={[mx, -0.088 - Math.cos((i - 2) * 0.65) * 0.024, 0.258]}>
            <sphereGeometry args={[0.016, 8, 8]} />
            <meshStandardMaterial color="#1f242d" roughness={0.4} />
          </mesh>
        ))}
        {/* Tilted Cozy Navy Knit Beanie Hat with Cream Cuff & Fluffy Pom-Pom */}
        <group position={[0, 0.16, -0.01]} rotation={[-0.12, 0, 0.16]}>
          <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.245, 0.055, 10, 20]} />
            <meshStandardMaterial color="#f5ead6" roughness={0.92} />
          </mesh>
          <mesh position={[0, 0.16, 0]} castShadow>
            <coneGeometry args={[0.245, 0.34, 16]} />
            <meshStandardMaterial color="#2a4469" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.35, 0]} castShadow>
            <sphereGeometry args={[0.072, 12, 10]} />
            <meshStandardMaterial color="#f7efe0" roughness={0.92} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

/** Warm-Lit Winter Evergreen Pine Tree with Golden Twinkling Fairy Bulbs & Star Topper */
const WinterFestivePine: React.FC<{ position: [number, number, number]; lightsOn: boolean }> = ({
  position,
  lightsOn,
}) => {
  const bulbs = useMemo(
    () => [
      [-0.42, 0.85, 0.36],
      [0.44, 0.92, 0.28],
      [0.08, 0.88, -0.48],
      [-0.32, 1.48, -0.26],
      [0.34, 1.54, 0.24],
      [-0.1, 1.52, 0.38],
      [0.18, 2.08, 0.16],
      [-0.18, 2.12, -0.14],
    ] as [number, number, number][],
    []
  );

  return (
    <group position={position}>
      {/* Wooden Planter Tub */}
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.26, 0.4, 14]} />
        <meshStandardMaterial color="#6e4830" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.08, 0.1, 0.5, 10]} />
        <meshStandardMaterial color="#523728" roughness={0.9} />
      </mesh>
      {/* 3 Layered Snow-Tipped Evergreen Pine Tiers */}
      {[
        { y: 1.0, r: 0.72, h: 0.88 },
        { y: 1.58, r: 0.54, h: 0.78 },
        { y: 2.1, r: 0.36, h: 0.66 },
      ].map((tier, idx) => (
        <group key={idx} position={[0, tier.y, 0]}>
          <mesh castShadow receiveShadow>
            <coneGeometry args={[tier.r, tier.h, 12]} />
            <meshStandardMaterial color="#2f5947" roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.08, 0]}>
            <coneGeometry args={[tier.r * 0.82, tier.h * 0.72, 12]} />
            <meshStandardMaterial color="#ebf4fc" roughness={0.88} />
          </mesh>
        </group>
      ))}
      {/* Glowing Golden Star Topper & Fairy Bulbs */}
      <mesh position={[0, 2.52, 0]}>
        <octahedronGeometry args={[0.11, 0]} />
        <meshStandardMaterial
          color="#ffe999"
          emissive="#ffbf47"
          emissiveIntensity={lightsOn ? 2.6 : 0.6}
          toneMapped={!lightsOn}
        />
      </mesh>
      {bulbs.map((bp, i) => (
        <mesh key={i} position={bp}>
          <sphereGeometry args={[0.042, 8, 8]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? '#fff2c2' : '#ff8c7a'}
            emissive={i % 2 === 0 ? '#ffbd55' : '#ff6b57'}
            emissiveIntensity={lightsOn ? 2.3 : 0.25}
            toneMapped={!lightsOn}
          />
        </mesh>
      ))}
    </group>
  );
};

/** Spinning Pastel Spring Pinwheel (春日风车) reacting smoothly to windStrength! */
const SpringPinwheel: React.FC<{ position: [number, number, number]; wind: number }> = ({
  position,
  wind,
}) => {
  const bladesRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (bladesRef.current) {
      bladesRef.current.rotation.z -= delta * (1.2 + wind * 6.5);
    }
  });
  const bladeCols = ['#f7a3be', '#fce08b', '#9ad4f5', '#b5e3b6'];
  return (
    <group position={position} rotation={[0, 0.55, 0]}>
      <mesh position={[0, 0.52, 0]} castShadow>
        <cylinderGeometry args={[0.018, 0.022, 1.04, 8]} />
        <meshStandardMaterial color="#c49a6c" roughness={0.8} />
      </mesh>
      <group ref={bladesRef} position={[0, 1.02, 0.035]}>
        {bladeCols.map((col, idx) => (
          <group key={idx} rotation={[0, 0, (idx * Math.PI) / 2]}>
            <mesh position={[0.14, 0.06, 0]} rotation={[0.15, 0.22, 0.35]}>
              <boxGeometry args={[0.26, 0.13, 0.012]} />
              <meshStandardMaterial color={col} roughness={0.65} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0, 0.015]}>
          <sphereGeometry args={[0.036, 8, 8]} />
          <meshStandardMaterial color="#fff7e6" />
        </mesh>
      </group>
    </group>
  );
};

/** Fluttering Animated Butterflies for Spring & Sunny Summer */
const AnimatedButterflies: React.FC<{ colors: [string, string, string] }> = ({ colors }) => {
  const groupRef = useRef<THREE.Group>(null);
  const centers: [number, number, number][] = [
    [-6.55, 1.05, -0.8],
    [-6.7, 1.2, 0.6],
    [6.1, 1.15, 2.25],
  ];

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.children.forEach((b, idx) => {
      const c = centers[idx];
      const speed = 0.9 + idx * 0.25;
      const x = c[0] + Math.sin(t * speed + idx * 2) * 0.65;
      const y = c[1] + Math.sin(t * 2.4 + idx) * 0.22;
      const z = c[2] + Math.sin(t * speed * 2 + idx) * 0.45;
      b.position.set(x, y, z);
      b.rotation.y = Math.cos(t * speed + idx * 2) * 1.4;
      const flap = Math.sin(t * 14 + idx * 3) * 0.65;
      if (b.children[0]) b.children[0].rotation.z = flap;
      if (b.children[1]) b.children[1].rotation.z = -flap;
    });
  });

  return (
    <group ref={groupRef}>
      {centers.map((_, idx) => (
        <group key={idx}>
          <mesh position={[-0.04, 0, 0]}>
            <planeGeometry args={[0.08, 0.06]} />
            <meshBasicMaterial color={colors[idx % 3]} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0.04, 0, 0]}>
            <planeGeometry args={[0.08, 0.06]} />
            <meshBasicMaterial color={colors[idx % 3]} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Lush Multi-Layered Summer Emerald Bush with Blooming Hydrangea Clusters (绣球花丛) */
const SummerHydrangeaBush: React.FC<{
  position: [number, number, number];
  scale?: number;
  bloomColor?: string;
}> = ({ position, scale = 1, bloomColor = '#7cb9eb' }) => (
  <group position={position} scale={scale}>
    {[
      [0, 0.28, 0, 0.42, '#3d7d4c'],
      [-0.32, 0.22, 0.16, 0.32, '#4d915c'],
      [0.34, 0.24, -0.14, 0.34, '#367044'],
      [0.08, 0.2, 0.3, 0.28, '#5ca36a'],
      [-0.16, 0.24, -0.28, 0.3, '#468755'],
    ].map(([bx, by, bz, br, col], i) => (
      <mesh key={i} position={[bx as number, by as number, bz as number]} castShadow receiveShadow>
        <sphereGeometry args={[br as number, 12, 10]} />
        <meshStandardMaterial color={col as string} roughness={0.86} />
      </mesh>
    ))}
    {/* Plump Blooming Summer Hydrangea Globes */}
    {[
      [-0.18, 0.52, 0.22],
      [0.24, 0.5, 0.14],
      [0.02, 0.62, -0.12],
      [-0.28, 0.42, -0.16],
    ].map(([fx, fy, fz], i) => (
      <mesh key={`fl-${i}`} position={[fx, fy, fz]} castShadow>
        <sphereGeometry args={[0.135, 10, 8]} />
        <meshStandardMaterial color={i % 2 === 0 ? bloomColor : '#b3a3e8'} roughness={0.78} />
      </mesh>
    ))}
  </group>
);

/** Cozy Autumn Fallen Maple Leaf Pile, Warm Pumpkins & Leaning Wooden Broom */
const AutumnHarvestCorner: React.FC<{ position: [number, number, number]; lightsOn: boolean }> = ({
  position,
  lightsOn,
}) => (
  <group position={position}>
    {/* Soft Layered Fallen Maple Leaf Pile */}
    {[
      [0, 0.08, 0, 0.62, '#d97634'],
      [-0.36, 0.06, 0.24, 0.42, '#c44d33'],
      [0.38, 0.06, -0.18, 0.44, '#e6a645'],
      [0.12, 0.12, 0.15, 0.35, '#d96932'],
    ].map(([lx, ly, lz, lr, col], i) => (
      <mesh
        key={i}
        position={[lx as number, ly as number, lz as number]}
        scale={[1.2, 0.35, 1.15]}
        receiveShadow
      >
        <sphereGeometry args={[lr as number, 12, 8]} />
        <meshStandardMaterial color={col as string} roughness={0.9} />
      </mesh>
    ))}
    {/* Two Plump Warm Autumn Pumpkins (subtle lantern glow at night!) */}
    <group position={[-0.18, 0.28, 0.18]}>
      <mesh scale={[1.18, 0.85, 1.15]} castShadow>
        <sphereGeometry args={[0.24, 14, 12]} />
        <meshStandardMaterial
          color="#e87b2c"
          emissive="#ff8b2b"
          emissiveIntensity={lightsOn ? 0.35 : 0}
          roughness={0.68}
        />
      </mesh>
      <mesh position={[0, 0.22, 0]} rotation={[0.1, 0, 0.15]}>
        <cylinderGeometry args={[0.025, 0.04, 0.11, 7]} />
        <meshStandardMaterial color="#4f663a" roughness={0.9} />
      </mesh>
    </group>
    <group position={[0.24, 0.22, 0.22]}>
      <mesh scale={[1.15, 0.82, 1.12]} castShadow>
        <sphereGeometry args={[0.17, 12, 10]} />
        <meshStandardMaterial color="#f0a83c" roughness={0.68} />
      </mesh>
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.018, 0.028, 0.08, 6]} />
        <meshStandardMaterial color="#4f663a" roughness={0.9} />
      </mesh>
    </group>
    {/* Vintage Wooden Leaf-Sweeping Broom resting cleanly beside the pile */}
    <group position={[0.52, 0.56, -0.12]} rotation={[0.18, 0.3, -0.28]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.02, 0.022, 1.15, 8]} />
        <meshStandardMaterial color="#8c5f3c" roughness={0.85} />
      </mesh>
      <mesh position={[0, -0.58, 0]} castShadow>
        <coneGeometry args={[0.15, 0.32, 10]} />
        <meshStandardMaterial color="#c99c57" roughness={0.95} />
      </mesh>
    </group>
  </group>
);

/**
 * Rich 4-Season Dedicated Outdoor Vignettes around 《深夜书店》:
 * - Spring: Spinning pinwheel, pastel flower beds, picnic flower basket, butterflies, sakura petal carpet
 * - Summer: Lush overflowing emerald bushes & blue/lavender hydrangeas, chilled iced drink, butterflies
 * - Autumn: Golden/crimson maple shrubs, fallen leaf piles, warm autumn pumpkins & wooden broom
 * - Winter: Adorable Q-version hero Snowman + mini snowman across street, lit winter pine tree & snowdrifts
 */
export const SeasonalWorldDecor: React.FC<{
  season: SeasonType;
  wind: number;
  lightsOn: boolean;
  daylight: number;
}> = ({ season, wind, lightsOn, daylight }) => {
  return (
    <group>
      {/* ==================== 🌸 SPRING: SAKURA PINWHEEL, FLOWER BASKET & BUTTERFLIES ==================== */}
      {season === 'spring' && (
        <group>
          <SpringPinwheel position={[-6.35, 0.22, -0.25]} wind={wind} />
          {/* Pastel Blooming Flower Bushes along West Garden Strip */}
          {[
            { pos: [-6.75, 0.22, -1.35] as [number, number, number], col: '#f7b2ca' },
            { pos: [-6.7, 0.22, -2.35] as [number, number, number], col: '#e8c4f2' },
            { pos: [-6.7, 0.22, 0.55] as [number, number, number], col: '#ffe2ec' },
          ].map((b, i) => (
            <SummerHydrangeaBush key={i} position={b.pos} scale={0.78} bloomColor={b.col} />
          ))}
          {/* Woven Spring Picnic Flower Basket beside the Park Bench */}
          <group position={[-2.12, 0.185, 5.82]}>
            <mesh position={[0, 0.14, 0]} castShadow>
              <cylinderGeometry args={[0.2, 0.16, 0.26, 12]} />
              <meshStandardMaterial color="#c2935b" roughness={0.88} />
            </mesh>
            <mesh position={[0, 0.3, 0]}>
              <torusGeometry args={[0.17, 0.018, 6, 16, Math.PI]} />
              <meshStandardMaterial color="#9c6e3b" roughness={0.85} />
            </mesh>
            {[-0.08, 0, 0.08].map((fx, i) => (
              <mesh key={i} position={[fx, 0.28, (i - 1) * 0.04]}>
                <sphereGeometry args={[0.075, 8, 8]} />
                <meshStandardMaterial color={['#f7a8c4', '#fff5f8', '#f5d98c'][i]} roughness={0.78} />
              </mesh>
            ))}
          </group>
          {/* Soft Pink Sakura Petal Mats scattered on Front Courtyard */}
          {[
            [4.8, 0.195, 5.1],
            [5.8, 0.195, 4.4],
            [1.6, 0.195, 5.9],
            [-4.6, 0.195, 4.8],
          ].map(([px, py, pz], i) => (
            <mesh key={i} position={[px, py, pz]} rotation={[-Math.PI / 2, 0, i * 0.9]}>
              <circleGeometry args={[0.42 + (i % 2) * 0.18, 10]} />
              <meshStandardMaterial color="#f9c2d6" transparent opacity={0.72} roughness={0.9} />
            </mesh>
          ))}
          {daylight > 0.25 && <AnimatedButterflies colors={['#ffd1e3', '#fff4b8', '#c4e8ff']} />}
        </group>
      )}

      {/* ==================== 🌿 SUMMER: LUSH OVERFLOWING GREENERY, HYDRANGEAS & ICED DRINK ==================== */}
      {season === 'summer' && (
        <group>
          {/* Overflowing Lush Emerald & Hydrangea Bushes along West Garden Strip */}
          <SummerHydrangeaBush position={[-6.8, 0.22, -2.55]} scale={1.08} bloomColor="#6bb4eb" />
          <SummerHydrangeaBush position={[-6.72, 0.22, -1.15]} scale={1.18} bloomColor="#9a8fe8" />
          <SummerHydrangeaBush position={[-6.8, 0.22, 0.25]} scale={1.02} bloomColor="#7ac4f0" />
          {/* Lush Courtyard Corner Shrubs flanking East Terrace */}
          <SummerHydrangeaBush position={[6.9, 0.185, -1.55]} scale={0.92} bloomColor="#74bce8" />
          <SummerHydrangeaBush position={[6.9, 0.185, 2.35]} scale={0.86} bloomColor="#a899ed" />
          {/* Chilled Summer Iced Lemonade Glass on the East Patio Umbrella Table */}
          <group position={[6.18, 0.87, 0.65]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.048, 0.036, 0.14, 12]} />
              <meshStandardMaterial color="#fce068" transparent opacity={0.86} roughness={0.18} />
            </mesh>
            <mesh position={[0.02, 0.09, 0]} rotation={[0, 0, -0.25]}>
              <cylinderGeometry args={[0.008, 0.008, 0.14, 6]} />
              <meshStandardMaterial color="#f45b69" />
            </mesh>
          </group>
          {daylight > 0.25 && <AnimatedButterflies colors={['#ffe680', '#9ee6ff', '#ffb8d0']} />}
        </group>
      )}

      {/* ==================== 🍁 AUTUMN: CRIMSON MAPLE SHRUBS, LEAF PILES, PUMPKINS & BROOM ==================== */}
      {season === 'autumn' && (
        <group>
          <AutumnHarvestCorner position={[5.45, 0.185, 5.2]} lightsOn={lightsOn} />
          {/* Warm Crimson & Gold Autumn Shrubs along West Garden Strip */}
          {[
            { pos: [-6.78, 0.22, -2.35] as [number, number, number], col: '#d45835' },
            { pos: [-6.72, 0.22, -0.95] as [number, number, number], col: '#e89d3c' },
            { pos: [-6.78, 0.22, 0.4] as [number, number, number], col: '#c24830' },
          ].map((s, i) => (
            <group key={i} position={s.pos}>
              <mesh position={[0, 0.26, 0]} castShadow>
                <sphereGeometry args={[0.38, 12, 10]} />
                <meshStandardMaterial color={s.col} roughness={0.88} />
              </mesh>
              <mesh position={[0.25, 0.2, 0.16]} castShadow>
                <sphereGeometry args={[0.26, 10, 8]} />
                <meshStandardMaterial color="#e6a84c" roughness={0.88} />
              </mesh>
            </group>
          ))}
          {/* Extra Golden Fallen Leaf Piles around Courtyard */}
          {[
            [-5.55, 0.21, 3.2],
            [6.85, 0.21, -1.65],
          ].map(([lx, ly, lz], i) => (
            <mesh key={i} position={[lx, ly, lz]} scale={[1.35, 0.3, 1.15]} receiveShadow>
              <sphereGeometry args={[0.45, 10, 8]} />
              <meshStandardMaterial color={i === 0 ? '#d97634' : '#c95232'} roughness={0.92} />
            </mesh>
          ))}
        </group>
      )}

      {/* ==================== ❄️ WINTER: HERO SNOWMAN, MINI SNOWMAN, LIT PINE TREE & LUSH SNOWDRIFTS ==================== */}
      {season === 'winter' && (
        <group>
          {/* Adorable Hero Q-Version Snowman on Front-Right Courtyard! */}
          <CuteWinterSnowman position={[5.45, 0.185, 5.25]} rotationY={-0.38} scale={1.0} />
          {/* Cute Mini Companion Snowman across the South Road beside the Bus Stop */}
          <CuteWinterSnowman position={[7.8, 0.12, 16.0]} rotationY={Math.PI + 0.25} scale={0.74} />
          {/* Warm-Lit Festive Evergreen Pine Tree on West Garden Strip */}
          <WinterFestivePine position={[-6.65, 0.22, -0.95]} lightsOn={lightsOn} />
          {/* Lush Sculpted Fluffy Snowdrifts around the Bookstore Perimeter, Trees & Plaza Corners */}
          {[
            [-7.25, 0.22, 3.65, 0.85, 1.55, 0.42, 1.25],
            [-6.65, 0.22, 5.85, 0.78, 1.65, 0.36, 1.15],
            [-4.65, 0.22, 5.95, 0.72, 1.55, 0.30, 0.95],
            [-1.75, 0.22, 5.65, 0.64, 1.65, 0.26, 0.85],
            [4.55, 0.22, 5.95, 0.82, 1.55, 0.35, 1.15],
            [6.75, 0.22, 4.95, 0.78, 1.45, 0.38, 1.25],
            [6.85, 0.22, 2.45, 0.74, 1.35, 0.34, 1.45],
            [7.05, 0.22, -1.65, 0.82, 1.45, 0.42, 1.35],
            [6.45, 0.22, -5.25, 0.86, 1.55, 0.40, 1.25],
            [2.45, 0.22, -5.45, 0.88, 1.85, 0.36, 1.10],
            [-1.85, 0.22, -5.35, 0.92, 1.95, 0.38, 1.15],
            [-5.65, 0.22, -5.85, 0.88, 1.65, 0.44, 1.25],
            [-6.85, 0.22, -2.55, 0.78, 1.35, 0.36, 1.55],
            // Opposite-street fluffy sidewalk snowbanks
            [15.8, 0.16, 4.8, 1.15, 1.25, 0.38, 2.15],
            [-15.8, 0.16, 3.2, 1.15, 1.25, 0.38, 2.15],
            [-4.5, 0.16, 15.2, 1.15, 2.25, 0.38, 1.15],
            [4.5, 0.16, 15.2, 1.10, 2.15, 0.36, 1.15],
            [-3.5, 0.16, -14.8, 1.15, 2.25, 0.38, 1.15],
          ].map(([sx, sy, sz, sr, scx, scy, scz], i) => (
            <mesh key={i} position={[sx, sy, sz]} scale={[scx, scy, scz]} receiveShadow>
              <sphereGeometry args={[sr, 12, 8]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#f6faff' : '#edf5fc'} roughness={0.88} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};
