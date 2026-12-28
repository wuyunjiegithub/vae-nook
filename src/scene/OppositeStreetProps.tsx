import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SeasonType } from '../types/archive';

/**
 * Animated Cantilevered Cartoon Traffic Light (红绿灯) with cycling Red / Yellow / Green lenses
 * and miniature pedestrian walk-signal box!
 */
export const CartoonTrafficLight: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  phaseOffset?: number;
}> = ({ position, rotationY = 0, phaseOffset = 0 }) => {
  const redRef = useRef<THREE.MeshStandardMaterial>(null);
  const yellowRef = useRef<THREE.MeshStandardMaterial>(null);
  const greenRef = useRef<THREE.MeshStandardMaterial>(null);
  const pedGreenRef = useRef<THREE.MeshStandardMaterial>(null);
  const pedRedRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    // Realistic 16s traffic cycle: 0..6.5s Green -> 6.5..8s Yellow -> 8..16s Red
    const t = (clock.getElapsedTime() + phaseOffset * 8) % 16;
    const isGreen = t < 6.5;
    const isYellow = t >= 6.5 && t < 8.0;
    const isRed = t >= 8.0;

    if (redRef.current) {
      redRef.current.emissiveIntensity = isRed ? 2.8 : 0.08;
      redRef.current.color.set(isRed ? '#ff4d42' : '#4a1b19');
    }
    if (yellowRef.current) {
      yellowRef.current.emissiveIntensity = isYellow ? 2.8 : 0.08;
      yellowRef.current.color.set(isYellow ? '#ffc436' : '#4a3a14');
    }
    if (greenRef.current) {
      greenRef.current.emissiveIntensity = isGreen ? 2.6 : 0.08;
      greenRef.current.color.set(isGreen ? '#2ce88a' : '#13422b');
    }
    if (pedGreenRef.current) {
      pedGreenRef.current.emissiveIntensity = isRed ? 2.2 : 0.06;
    }
    if (pedRedRef.current) {
      pedRedRef.current.emissiveIntensity = !isRed ? 2.2 : 0.06;
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Concrete Plinth & Dark Steel Pole */}
      <mesh position={[0, 0.16, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.22, 0.32, 12]} />
        <meshStandardMaterial color="#58606e" roughness={0.85} />
      </mesh>
      <mesh position={[0, 2.55, 0]} castShadow>
        <cylinderGeometry args={[0.072, 0.095, 4.7, 12]} />
        <meshStandardMaterial color="#363e4d" metalness={0.55} roughness={0.42} />
      </mesh>
      {/* Yellow/Black Safety Striping Band near bottom of pole */}
      <mesh position={[0, 0.85, 0]}>
        <cylinderGeometry args={[0.098, 0.098, 0.28, 12]} />
        <meshStandardMaterial color="#f5bd42" roughness={0.5} />
      </mesh>

      {/* Cantilevered Horizontal Signal Boom Arm extending over the road (+X) */}
      <mesh position={[1.38, 4.62, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.052, 0.066, 2.75, 10]} />
        <meshStandardMaterial color="#363e4d" metalness={0.55} roughness={0.42} />
      </mesh>
      {/* Diagonal Brace */}
      <mesh position={[0.45, 4.28, 0]} rotation={[0, 0, -0.78]}>
        <cylinderGeometry args={[0.025, 0.025, 0.9, 8]} />
        <meshStandardMaterial color="#454e5e" metalness={0.55} roughness={0.45} />
      </mesh>

      {/* Horizontal 3-Lens Traffic Signal Head facing +Z */}
      <group position={[2.05, 4.62, 0.14]}>
        <mesh castShadow>
          <boxGeometry args={[1.18, 0.44, 0.28]} />
          <meshStandardMaterial color="#1f2530" roughness={0.45} metalness={0.35} />
        </mesh>
        {/* Top White Trim */}
        <mesh position={[0, 0.23, 0]}>
          <boxGeometry args={[1.22, 0.04, 0.3]} />
          <meshStandardMaterial color="#d8e0eb" roughness={0.6} />
        </mesh>
        {/* Red, Yellow, Green Lenses + Visors */}
        {[
          { x: -0.34, ref: redRef, em: '#ff3b30' },
          { x: 0, ref: yellowRef, em: '#ffb800' },
          { x: 0.34, ref: greenRef, em: '#22d37a' },
        ].map((lens, idx) => (
          <group key={idx} position={[lens.x, 0, 0.145]}>
            <mesh>
              <circleGeometry args={[0.125, 18]} />
              <meshStandardMaterial
                ref={lens.ref}
                color={lens.em}
                emissive={lens.em}
                emissiveIntensity={idx === 0 ? 2.4 : 0.08}
                toneMapped={false}
              />
            </mesh>
            {/* Visor Hood */}
            <mesh position={[0, 0.09, 0.06]} rotation={[0.25, 0, 0]}>
              <cylinderGeometry args={[0.135, 0.135, 0.14, 14, 1, true, -Math.PI * 0.45, Math.PI * 0.9]} />
              <meshStandardMaterial color="#1b2029" side={THREE.DoubleSide} roughness={0.6} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Pedestrian Crosswalk Walk/Wait Box on Pole */}
      <group position={[0.18, 2.25, 0.08]}>
        <mesh castShadow>
          <boxGeometry args={[0.24, 0.44, 0.18]} />
          <meshStandardMaterial color="#232936" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.09, 0.095]}>
          <circleGeometry args={[0.062, 12]} />
          <meshStandardMaterial
            ref={pedRedRef}
            color="#ff4d42"
            emissive="#ff3b30"
            emissiveIntensity={2.0}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, -0.09, 0.095]}>
          <circleGeometry args={[0.062, 12]} />
          <meshStandardMaterial
            ref={pedGreenRef}
            color="#2ce88a"
            emissive="#22d37a"
            emissiveIntensity={0.08}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
};

/** Lightweight Far-Sidewalk Antique Streetlamp (warm emissive glow without extra shadow passes) */
export const FarSidewalkLamp: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  lightsOn: boolean;
  isWinter: boolean;
}> = ({ position, rotationY = 0, lightsOn, isWinter }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 0.2, 0]} castShadow>
      <cylinderGeometry args={[0.11, 0.16, 0.4, 10]} />
      <meshStandardMaterial color="#2c3340" metalness={0.55} roughness={0.45} />
    </mesh>
    <mesh position={[0, 2.1, 0]} castShadow>
      <cylinderGeometry args={[0.04, 0.065, 3.5, 10]} />
      <meshStandardMaterial color="#2c3340" metalness={0.55} roughness={0.45} />
    </mesh>
    <mesh position={[0.26, 3.82, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.026, 0.032, 0.54, 8]} />
      <meshStandardMaterial color="#2c3340" metalness={0.55} roughness={0.45} />
    </mesh>
    <group position={[0.48, 3.58, 0]}>
      <mesh position={[0, 0.21, 0]}>
        <coneGeometry args={[0.21, 0.17, 6]} />
        <meshStandardMaterial color={isWinter ? '#eef6fc' : '#252b36'} roughness={0.55} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.14, 0.11, 0.28, 6]} />
        <meshStandardMaterial
          color={lightsOn ? '#fff2cc' : '#dce6f2'}
          emissive={lightsOn ? '#ffbe66' : '#000000'}
          emissiveIntensity={lightsOn ? 2.6 : 0}
          toneMapped={!lightsOn}
        />
      </mesh>
    </group>
  </group>
);

/** Retro Street-Corner Beverage Vending Machine (自动贩卖机) */
const RetroVendingMachine: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  bodyColor?: string;
  lightsOn: boolean;
}> = ({ position, rotationY = 0, bodyColor = '#d9534f', lightsOn }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.96, 1.84, 0.68]} />
      <meshStandardMaterial color={bodyColor} roughness={0.42} metalness={0.18} />
    </mesh>
    {/* Glowing Drink Display Window */}
    <mesh position={[0, 1.24, 0.348]}>
      <planeGeometry args={[0.78, 0.72]} />
      <meshStandardMaterial
        color="#f0f8ff"
        emissive="#ccebff"
        emissiveIntensity={lightsOn ? 1.55 : 0.32}
        toneMapped={!lightsOn}
      />
    </mesh>
    {/* Tiny Colorful Drink Cans inside Display */}
    {[-0.26, -0.13, 0, 0.13, 0.26].map((cx, i) => (
      <React.Fragment key={i}>
        <mesh position={[cx, 1.38, 0.36]}>
          <boxGeometry args={[0.075, 0.13, 0.02]} />
          <meshStandardMaterial color={['#f43f5e', '#38bdf8', '#f59e0b', '#34d399', '#a78bfa'][i]} />
        </mesh>
        <mesh position={[cx, 1.12, 0.36]}>
          <boxGeometry args={[0.075, 0.13, 0.02]} />
          <meshStandardMaterial color={['#60a5fa', '#fbbf24', '#fb7185', '#4ade80', '#f97316'][i]} />
        </mesh>
      </React.Fragment>
    ))}
    {/* Pickup Flap & Coin Slot */}
    <mesh position={[0, 0.42, 0.345]}>
      <boxGeometry args={[0.68, 0.26, 0.04]} />
      <meshStandardMaterial color="#1f2530" roughness={0.5} />
    </mesh>
    <mesh position={[0.3, 0.75, 0.348]}>
      <boxGeometry args={[0.12, 0.18, 0.02]} />
      <meshStandardMaterial color="#e2e8f0" metalness={0.6} roughness={0.3} />
    </mesh>
  </group>
);

/** Cozy Retro Bus Stop Shelter across the South Road ("深夜书店站") */
const RetroBusStopShelter: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  lightsOn: boolean;
  isWinter: boolean;
}> = ({ position, rotationY = 0, lightsOn, isWinter }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* Steel Shelter Posts & Cantilever Roof */}
    {[-1.55, 1.55].map((px) => (
      <mesh key={px} position={[px, 1.25, -0.52]} castShadow>
        <boxGeometry args={[0.1, 2.5, 0.1]} />
        <meshStandardMaterial color="#384a54" metalness={0.55} roughness={0.42} />
      </mesh>
    ))}
    <mesh position={[0, 2.54, -0.05]} rotation={[0.06, 0, 0]} castShadow>
      <boxGeometry args={[3.55, 0.12, 1.48]} />
      <meshStandardMaterial color={isWinter ? '#f5faff' : '#4a6b65'} roughness={0.65} />
    </mesh>
    {isWinter && (
      <mesh position={[0, 2.66, -0.05]} rotation={[0.06, 0, 0]} castShadow>
        <boxGeometry args={[3.62, 0.15, 1.54]} />
        <meshStandardMaterial color="#ffffff" roughness={0.86} />
      </mesh>
    )}
    {/* Back Glass Panel */}
    <mesh position={[0, 1.32, -0.52]}>
      <boxGeometry args={[2.98, 2.1, 0.04]} />
      <meshPhysicalMaterial
        color="#d4ecff"
        transparent
        opacity={0.38}
        roughness={0.08}
        clearcoat={1}
      />
    </mesh>
    {/* Glowing Side Route-Map Lightbox */}
    <group position={[-1.58, 1.32, -0.05]}>
      <mesh castShadow>
        <boxGeometry args={[0.16, 1.95, 1.05]} />
        <meshStandardMaterial color="#2f3b45" roughness={0.5} />
      </mesh>
      <mesh position={[0.09, 0.05, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.88, 1.68]} />
        <meshStandardMaterial
          color="#fff4db"
          emissive="#ffd28a"
          emissiveIntensity={lightsOn ? 1.45 : 0.25}
          toneMapped={!lightsOn}
        />
      </mesh>
    </group>
    {/* Slatted Cedar Waiting Bench */}
    <mesh position={[0.25, 0.48, -0.25]} castShadow>
      <boxGeometry args={[1.95, 0.08, 0.42]} />
      <meshStandardMaterial color="#9c6a44" roughness={0.78} />
    </mesh>
    {[-0.45, 0.95].map((lx) => (
      <mesh key={lx} position={[lx, 0.24, -0.25]}>
        <boxGeometry args={[0.08, 0.48, 0.34]} />
        <meshStandardMaterial color="#2e3640" metalness={0.5} />
      </mesh>
    ))}
    {/* Round Lollipop Bus Stop Sign Pole */}
    <group position={[2.1, 0, 0.22]}>
      <mesh position={[0, 1.35, 0]} castShadow>
        <cylinderGeometry args={[0.032, 0.038, 2.7, 8]} />
        <meshStandardMaterial color="#dce4ee" metalness={0.55} roughness={0.35} />
      </mesh>
      <mesh position={[0, 2.65, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.26, 0.05, 18]} />
        <meshStandardMaterial color="#e8a946" roughness={0.4} />
      </mesh>
      <mesh position={[0, 2.65, 0.03]}>
        <circleGeometry args={[0.2, 16]} />
        <meshStandardMaterial color="#fff8eb" />
      </mesh>
    </group>
  </group>
);

/** Cute Low-Profile Cartoon Street-Corner Shops Across the Roads (小商铺) */
const OppositeCornerShop: React.FC<{
  kind: 'ramen' | 'flower' | 'bakery' | 'mart';
  position: [number, number, number];
  rotationY?: number;
  lightsOn: boolean;
  season: SeasonType;
  wind: number;
}> = ({ kind, position, rotationY = 0, lightsOn, season, wind }) => {
  const lanternRef = useRef<THREE.Group>(null);
  const isWinter = season === 'winter';

  useFrame(({ clock }) => {
    if (!lanternRef.current) return;
    const sway = Math.sin(clock.getElapsedTime() * (2.0 + wind * 2.5)) * (0.04 + wind * 0.12);
    lanternRef.current.rotation.z = sway;
  });

  const palette = {
    ramen: { wall: '#e8dcc7', trim: '#523829', roof: '#344252', awning: '#2a4166', glow: '#ffbe66' },
    flower: { wall: '#f2ece0', trim: '#5d7c6b', roof: '#6b8779', awning: '#d98a9a', glow: '#ffe1a8' },
    bakery: { wall: '#ebd3b8', trim: '#784830', roof: '#96543d', awning: '#c97b42', glow: '#ffc875' },
    mart: { wall: '#edf1f5', trim: '#386280', roof: '#46586e', awning: '#3e8099', glow: '#e2f4ff' },
  }[kind];

  const bloomColors =
    season === 'spring'
      ? ['#f7b5c9', '#fff4f8', '#d4b8eb']
      : season === 'summer'
        ? ['#f5cc53', '#6db8e8', '#f07d8b']
        : season === 'autumn'
          ? ['#e88a3c', '#cf563c', '#f2cf7e']
          : ['#eef5fc', '#a8c2d6', '#d45d55'];

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Single-Story Cozy Shop Body (Height 3.1m — stays gracefully lower than our 8.2m Hero Bookstore!) */}
      <mesh position={[0, 1.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.6, 3.1, 3.1]} />
        <meshStandardMaterial color={palette.wall} roughness={0.86} />
      </mesh>
      {/* Stone Plinth Base */}
      <mesh position={[0, 0.35, 0]}>
        <boxGeometry args={[4.7, 0.7, 3.2]} />
        <meshStandardMaterial color="#736c66" roughness={0.9} />
      </mesh>
      {/* Sloped Mini Roof / Parapet */}
      <mesh position={[0, 3.38, 0]} castShadow>
        <boxGeometry args={[5.05, 0.56, 3.55]} />
        <meshStandardMaterial color={isWinter ? '#f4f9fe' : palette.roof} roughness={0.82} />
      </mesh>
      {isWinter && (
        <mesh position={[0, 3.74, 0]} castShadow>
          <boxGeometry args={[5.18, 0.22, 3.68]} />
          <meshStandardMaterial color="#ffffff" roughness={0.86} />
        </mesh>
      )}

      {/* Warm Glowing Storefront Showcase Window & Wood Frame */}
      <mesh position={[-0.55, 1.55, 1.56]}>
        <boxGeometry args={[2.75, 1.65, 0.08]} />
        <meshStandardMaterial color={palette.trim} roughness={0.78} />
      </mesh>
      <mesh position={[-0.55, 1.55, 1.61]}>
        <planeGeometry args={[2.52, 1.44]} />
        <meshStandardMaterial
          color={lightsOn ? '#ffefc9' : '#c9e0f2'}
          emissive={palette.glow}
          emissiveIntensity={lightsOn ? 1.55 : 0.14}
          toneMapped={!lightsOn}
          roughness={0.18}
        />
      </mesh>
      {/* Storefront Door */}
      <mesh position={[1.5, 1.22, 1.56]}>
        <boxGeometry args={[0.98, 2.24, 0.08]} />
        <meshStandardMaterial color={palette.trim} roughness={0.75} />
      </mesh>
      <mesh position={[1.5, 1.52, 1.61]}>
        <planeGeometry args={[0.72, 1.15]} />
        <meshStandardMaterial
          color={lightsOn ? '#fff2d1' : '#c4dced'}
          emissive={palette.glow}
          emissiveIntensity={lightsOn ? 1.25 : 0.1}
        />
      </mesh>

      {/* Angled Striped Awning Canopy */}
      <mesh position={[0, 2.52, 1.98]} rotation={[0.32, 0, 0]} castShadow>
        <boxGeometry args={[4.55, 0.09, 0.96]} />
        <meshStandardMaterial color={palette.awning} roughness={0.85} />
      </mesh>
      {isWinter && (
        <mesh position={[0, 2.60, 1.98]} rotation={[0.32, 0, 0]} castShadow>
          <boxGeometry args={[4.60, 0.11, 1.00]} />
          <meshStandardMaterial color="#f6faff" roughness={0.86} />
        </mesh>
      )}
      {/* Glowing Top Fascia Sign Strip */}
      <mesh position={[0, 2.9, 1.6]}>
        <boxGeometry args={[3.2, 0.34, 0.12]} />
        <meshStandardMaterial
          color="#fff7e6"
          emissive={palette.glow}
          emissiveIntensity={lightsOn ? 1.35 : 0.18}
          toneMapped={!lightsOn}
        />
      </mesh>

      {/* Kind-Specific Charming Details */}
      {kind === 'ramen' && (
        <>
          {/* Hanging Indigo Noren Curtains */}
          {[-1.2, -0.45, 0.3].map((nx) => (
            <mesh key={nx} position={[nx, 2.02, 1.88]}>
              <boxGeometry args={[0.64, 0.56, 0.03]} />
              <meshStandardMaterial color="#253a5e" roughness={0.9} />
            </mesh>
          ))}
          {/* Swaying Red/Cream Paper Lanterns */}
          <group ref={lanternRef} position={[1.95, 2.22, 2.1]}>
            <mesh>
              <sphereGeometry args={[0.19, 12, 12]} />
              <meshStandardMaterial
                color="#ff6b52"
                emissive="#ff5238"
                emissiveIntensity={lightsOn ? 2.2 : 0.25}
                toneMapped={!lightsOn}
              />
            </mesh>
          </group>
          {/* Outdoor Wooden Counter & 2 Tiny Stools */}
          <mesh position={[-0.55, 0.85, 1.84]} castShadow>
            <boxGeometry args={[2.5, 0.08, 0.42]} />
            <meshStandardMaterial color="#8f5d3b" roughness={0.78} />
          </mesh>
          {[-1.1, -0.1].map((sx) => (
            <mesh key={sx} position={[sx, 0.34, 2.28]} castShadow>
              <cylinderGeometry args={[0.18, 0.16, 0.68, 10]} />
              <meshStandardMaterial color="#70482e" roughness={0.8} />
            </mesh>
          ))}
        </>
      )}

      {kind === 'flower' && (
        <group position={[-0.55, 0, 2.05]}>
          {/* Tiered Wooden Flower Display Stand with Colorful Seasonal Blooms */}
          <mesh position={[0, 0.42, 0]} castShadow>
            <boxGeometry args={[2.55, 0.84, 0.52]} />
            <meshStandardMaterial color="#9c6f4a" roughness={0.84} />
          </mesh>
          {[-0.95, -0.48, 0, 0.48, 0.95].map((fx, i) => (
            <group key={i} position={[fx, 0.92, 0.05]}>
              <mesh>
                <cylinderGeometry args={[0.13, 0.1, 0.18, 10]} />
                <meshStandardMaterial color="#b86d4b" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.16, 0]}>
                <sphereGeometry args={[0.17, 10, 10]} />
                <meshStandardMaterial color={bloomColors[i % bloomColors.length]} roughness={0.78} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {kind === 'bakery' && (
        <group position={[1.95, 0, 2.08]} rotation={[0, -0.25, 0]}>
          {/* Cute Wooden A-Frame Bakery Menu Stand */}
          <mesh position={[0, 0.48, 0]} rotation={[-0.14, 0, 0]} castShadow>
            <boxGeometry args={[0.52, 0.86, 0.05]} />
            <meshStandardMaterial color="#593a27" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.5, 0.032]} rotation={[-0.14, 0, 0]}>
            <planeGeometry args={[0.42, 0.68]} />
            <meshStandardMaterial color="#27313d" roughness={0.92} />
          </mesh>
        </group>
      )}

      {kind === 'mart' && (
        <>
          <RetroVendingMachine
            position={[-2.95, 0, 1.35]}
            bodyColor="#3a86b8"
            lightsOn={lightsOn}
          />
          <RetroVendingMachine
            position={[-4.05, 0, 1.35]}
            bodyColor="#d9534f"
            lightsOn={lightsOn}
          />
        </>
      )}
    </group>
  );
};

/** Cute Cartoon Red Fire Hydrant */
const CartoonFireHydrant: React.FC<{ position: [number, number, number] }> = ({ position }) => (
  <group position={position}>
    <mesh position={[0, 0.34, 0]} castShadow>
      <cylinderGeometry args={[0.12, 0.15, 0.68, 12]} />
      <meshStandardMaterial color="#cf3f36" roughness={0.45} metalness={0.2} />
    </mesh>
    <mesh position={[0, 0.72, 0]}>
      <sphereGeometry args={[0.13, 10, 10]} />
      <meshStandardMaterial color="#cf3f36" roughness={0.45} />
    </mesh>
    <mesh position={[0, 0.48, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.055, 0.055, 0.34, 8]} />
      <meshStandardMaterial color="#b5332b" roughness={0.5} />
    </mesh>
  </group>
);

/**
 * Full Lively Opposite-Street Neighborhood Ring across all 4 Roads:
 * - Animated Crossroads Traffic Lights (红绿灯)
 * - Far-Sidewalk Streetlamps (路灯)
 * - 4 Low-Profile Corner Shops (拉面小铺 / 鲜花店 / 复古面包坊 / 24H便利屋+自动贩卖机)
 * - Retro Bus Stop Shelter (深夜书店站) + Vending Machine + Fire Hydrants
 */
export const OppositeStreetScene: React.FC<{
  lightsOn: boolean;
  season: SeasonType;
  wind: number;
}> = ({ lightsOn, season, wind }) => {
  const isWinter = season === 'winter';

  return (
    <group>
      {/* ==================== ANIMATED CROSSROADS TRAFFIC LIGHTS (红绿灯) ==================== */}
      {/* South-East Corner facing South Road */}
      <CartoonTrafficLight position={[15.1, 0.12, 14.3]} rotationY={Math.PI} phaseOffset={0} />
      {/* South-West Corner facing West Road */}
      <CartoonTrafficLight position={[-15.1, 0.12, 14.3]} rotationY={Math.PI / 2} phaseOffset={1} />
      {/* North-East Corner facing East Road */}
      <CartoonTrafficLight position={[15.1, 0.12, -14.1]} rotationY={-Math.PI / 2} phaseOffset={1} />
      {/* North-West Corner facing North Road */}
      <CartoonTrafficLight position={[-15.1, 0.12, -14.1]} rotationY={0} phaseOffset={0} />

      {/* ==================== FAR-SIDEWALK STREETLAMPS (马路对面路灯) ==================== */}
      <FarSidewalkLamp position={[16.0, 0.12, 1.5]} rotationY={Math.PI} lightsOn={lightsOn} isWinter={isWinter} />
      <FarSidewalkLamp position={[16.0, 0.12, 10.5]} rotationY={Math.PI} lightsOn={lightsOn} isWinter={isWinter} />
      <FarSidewalkLamp position={[-16.0, 0.12, 6.2]} rotationY={0} lightsOn={lightsOn} isWinter={isWinter} />
      <FarSidewalkLamp position={[-16.0, 0.12, -8.0]} rotationY={0} lightsOn={lightsOn} isWinter={isWinter} />
      <FarSidewalkLamp position={[-1.5, 0.12, 15.2]} rotationY={Math.PI / 2} lightsOn={lightsOn} isWinter={isWinter} />
      <FarSidewalkLamp position={[9.5, 0.12, 15.2]} rotationY={Math.PI / 2} lightsOn={lightsOn} isWinter={isWinter} />
      <FarSidewalkLamp position={[2.0, 0.12, -15.0]} rotationY={-Math.PI / 2} lightsOn={lightsOn} isWinter={isWinter} />
      <FarSidewalkLamp position={[-8.0, 0.12, -15.0]} rotationY={-Math.PI / 2} lightsOn={lightsOn} isWinter={isWinter} />

      {/* ==================== 4 COZY LOW-PROFILE CORNER SHOPS ACROSS THE ROADS ==================== */}
      {/* Across East Road: Midnight Ramen & Oden Shop */}
      <OppositeCornerShop
        kind="ramen"
        position={[18.8, 0.12, -3.2]}
        rotationY={-Math.PI / 2}
        lightsOn={lightsOn}
        season={season}
        wind={wind}
      />
      {/* Across East Road South: Corner Flower Boutique */}
      <OppositeCornerShop
        kind="flower"
        position={[18.8, 0.12, 6.4]}
        rotationY={-Math.PI / 2}
        lightsOn={lightsOn}
        season={season}
        wind={wind}
      />
      {/* Across South Road West: Retro Corner Bakery */}
      <OppositeCornerShop
        kind="bakery"
        position={[-7.2, 0.12, 18.2]}
        rotationY={Math.PI}
        lightsOn={lightsOn}
        season={season}
        wind={wind}
      />
      {/* Across West Road: 24H Mini Mart + Vending Machines */}
      <OppositeCornerShop
        kind="mart"
        position={[-18.8, 0.12, -1.6]}
        rotationY={Math.PI / 2}
        lightsOn={lightsOn}
        season={season}
        wind={wind}
      />
      {/* Across North Road (visible cleanly behind the hero bookstore!): Cozy Vinyl Tea Kiosk & Flower Corner */}
      <OppositeCornerShop
        kind="bakery"
        position={[6.8, 0.12, -18.2]}
        rotationY={0}
        lightsOn={lightsOn}
        season={season}
        wind={wind}
      />
      <OppositeCornerShop
        kind="flower"
        position={[-6.8, 0.12, -18.2]}
        rotationY={0}
        lightsOn={lightsOn}
        season={season}
        wind={wind}
      />

      {/* ==================== RETRO BUS STOP SHELTER, VENDING MACHINE & FIRE HYDRANTS ==================== */}
      <RetroBusStopShelter
        position={[4.2, 0.12, 16.0]}
        rotationY={Math.PI}
        lightsOn={lightsOn}
        isWinter={isWinter}
      />
      <RetroVendingMachine
        position={[16.5, 0.12, -9.2]}
        rotationY={-Math.PI / 2}
        bodyColor="#e06d53"
        lightsOn={lightsOn}
      />
      <RetroVendingMachine
        position={[0.4, 0.12, -16.2]}
        rotationY={0}
        bodyColor="#3a86b8"
        lightsOn={lightsOn}
      />
      <CartoonFireHydrant position={[15.7, 0.12, 13.0]} />
      <CartoonFireHydrant position={[-15.7, 0.12, 12.6]} />
      <CartoonFireHydrant position={[13.2, 0.12, -15.2]} />
    </group>
  );
};
