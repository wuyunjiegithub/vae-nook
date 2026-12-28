import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SONG_MAP } from '../data/songs';
import { useNookStore } from '../store/useNookStore';
import {
  createBoutiqueWordmarkTexture,
  createHangingPlaqueTexture,
  createPlasterTexture,
  createPoeticEaselTexture,
  createRoofShingleTexture,
  createStoneDadoTexture,
  createWindowNeonTexture,
  createWoodPlankTexture,
  getCartoonGlassTexture,
} from '../utils/proceduralTextures';
import { computeDaylightParams } from './EnvironmentWorld';
import { doorMotionRef } from './doorMotionRef';

/**
 * Enlarged 9.6m × 8.2m Boutique Cartoon Bookstore (《深夜书店 · Vae Nook》)
 * - Viral "网红独立书店" aesthetic: curved coffee take-out window, floral climbing entrance arch,
 *   integrated sculptural facade wordmark (NO clunky horizontal hanging board!), hanging window neon,
 *   and tactile reflective anime/cartoon glass panes with specular sheen.
 * - ALL 4 WALLS STAY INTACT when standing indoors on Floor 1 or Floor 2 (so looking South/East/West/North
 *   shows complete cozy architecture & reflective glass views of the street outside!).
 *   Only 'dollhouse' cutaway mode lifts the roof & front/right facade.
 */

/** Glossy Reflective Cartoon Architectural Glass Pane (never invisible like empty air!) */
const ReflectiveGlassPane: React.FC<{
  args: [number, number, number];
  position: [number, number, number];
  rotation?: [number, number, number];
}> = ({ args, position, rotation = [0, 0, 0] }) => {
  const glassTex = useMemo(() => getCartoonGlassTexture(), []);
  return (
    <mesh position={position} rotation={rotation}>
      <boxGeometry args={args} />
      <meshPhysicalMaterial
        color="#d4ecff"
        map={glassTex}
        transparent
        opacity={0.34}
        roughness={0.06}
        metalness={0.18}
        reflectivity={0.95}
        clearcoat={1}
        clearcoatRoughness={0.05}
        depthWrite={false}
      />
    </mesh>
  );
};

/** Delicate hanging fairy-light strings draped cleanly along the front awning & side eave */
const WarmFairyLights: React.FC<{ lightsOn: boolean }> = ({ lightsOn }) => {
  const bulbs = useMemo(() => {
    const arr: [number, number, number][] = [];
    // Front awning scalloped edge
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      const x = -4.55 + u * 6.0;
      const sag = Math.sin(u * Math.PI) * 0.18;
      arr.push([x, 3.22 - sag, 5.18]);
    }
    // Right café storefront window eave
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      const z = -3.45 + u * 6.9;
      const sag = Math.sin(u * Math.PI) * 0.2;
      arr.push([5.02, 3.45 - sag, z]);
    }
    return arr;
  }, []);

  return (
    <group>
      {bulbs.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <sphereGeometry args={[0.046, 8, 8]} />
          <meshStandardMaterial
            color={lightsOn ? '#fff4d4' : '#ded6c8'}
            emissive={lightsOn ? '#ffc15e' : '#000000'}
            emissiveIntensity={lightsOn ? 2.5 : 0}
            toneMapped={!lightsOn}
          />
        </mesh>
      ))}
    </group>
  );
};

/** Seasonal Flower Box under storefront windows */
const WindowFlowerBox: React.FC<{
  position: [number, number, number];
  width?: number;
  season: string;
}> = ({ position, width = 1.9, season }) => {
  const bloomColors =
    season === 'spring'
      ? ['#f7bfd1', '#fff5f8', '#d7c2eb']
      : season === 'summer'
        ? ['#82bce0', '#f7e59e', '#ffffff']
        : season === 'autumn'
          ? ['#e69d55', '#cf6446', '#f2d9a2']
          : ['#eef5fc', '#b6cbd9', '#d16d60'];

  const count = Math.max(5, Math.floor(width * 4));
  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width, 0.24, 0.28]} />
        <meshStandardMaterial color="#785139" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.11, 0]}>
        <boxGeometry args={[width - 0.08, 0.08, 0.22]} />
        <meshStandardMaterial color={season === 'winter' ? '#e5eff7' : '#4d7550'} roughness={0.9} />
      </mesh>
      {Array.from({ length: count }, (_, i) => {
        const bx = -width / 2 + 0.16 + (i / (count - 1)) * (width - 0.32);
        return (
          <mesh key={i} position={[bx, 0.2 + (i % 2) * 0.04, i % 2 === 0 ? 0.035 : -0.035]}>
            <sphereGeometry args={[0.072, 8, 8]} />
            <meshStandardMaterial color={bloomColors[i % bloomColors.length]} roughness={0.8} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Climbing Seasonal Floral Arch framing the Instagrammable Bookstore Entrance! */
const EntranceFloralArch: React.FC<{
  position: [number, number, number];
  season: string;
  lightsOn: boolean;
}> = ({ position, season, lightsOn }) => {
  const blooms =
    season === 'spring'
      ? ['#f9b8cc', '#ffe3ec', '#f29cb8']
      : season === 'summer'
        ? ['#fff9e6', '#8cc2e0', '#f7e19c']
        : season === 'autumn'
          ? ['#e8964c', '#d16143', '#f5d28c']
          : ['#edf5fc', '#b8cfdf', '#d96b60'];

  const nodes = useMemo(() => {
    const list: [number, number, number][] = [];
    // Left pillar climb
    for (let i = 0; i < 6; i++) list.push([-0.92, 0.4 + i * 0.44, 0.16]);
    // Right pillar climb
    for (let i = 0; i < 6; i++) list.push([0.92, 0.4 + i * 0.44, 0.16]);
    // Top arch curve
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI - (i / 8) * Math.PI;
      list.push([Math.cos(a) * 0.94, 2.75 + Math.sin(a) * 0.56, 0.18]);
    }
    return list;
  }, []);

  return (
    <group position={position}>
      {nodes.map(([nx, ny, nz], idx) => (
        <group key={idx} position={[nx, ny, nz]}>
          <mesh castShadow>
            <sphereGeometry args={[0.14 + (idx % 3) * 0.025, 8, 8]} />
            <meshStandardMaterial
              color={season === 'winter' ? '#4d6b66' : idx % 2 === 0 ? '#497a54' : '#5f9169'}
              roughness={0.88}
            />
          </mesh>
          <mesh position={[(idx % 2 === 0 ? 0.06 : -0.06), 0.05, 0.08]}>
            <sphereGeometry args={[0.068, 8, 8]} />
            <meshStandardMaterial color={blooms[idx % blooms.length]} roughness={0.78} />
          </mesh>
          {idx % 3 === 0 && lightsOn && (
            <mesh position={[0, -0.04, 0.11]}>
              <sphereGeometry args={[0.028, 6, 6]} />
              <meshStandardMaterial
                color="#fff3cc"
                emissive="#ffbd55"
                emissiveIntensity={2.5}
                toneMapped={false}
              />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
};

/** Arched Loft Window with Reflective Glass (transparent so Floor 2 looks out cleanly!) */
const ArchedBoutiqueWindow: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  lightsOn: boolean;
  seeThrough?: boolean;
}> = ({ position, rotationY = 0, lightsOn, seeThrough = false }) => {
  const glassTex = useMemo(() => getCartoonGlassTexture(), []);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Warm Walnut Outer Sill & Frame */}
      <mesh position={[-0.58, 0.06, 0]}>
        <boxGeometry args={[0.08, 1.32, 0.14]} />
        <meshStandardMaterial color="#4e3525" roughness={0.8} />
      </mesh>
      <mesh position={[0.58, 0.06, 0]}>
        <boxGeometry args={[0.08, 1.32, 0.14]} />
        <meshStandardMaterial color="#4e3525" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.72, 0]}>
        <boxGeometry args={[1.26, 0.09, 0.14]} />
        <meshStandardMaterial color="#4e3525" roughness={0.8} />
      </mesh>
      <mesh position={[0, -0.6, 0.06]} castShadow>
        <boxGeometry args={[1.38, 0.1, 0.24]} />
        <meshStandardMaterial color="#d1c5b4" roughness={0.86} />
      </mesh>
      {/* Reflective Glass Pane or Warm Glowing Loft Pane */}
      {seeThrough ? (
        <ReflectiveGlassPane args={[1.08, 1.24, 0.04]} position={[0, 0.06, 0]} />
      ) : (
        <mesh position={[0, 0.06, 0.02]}>
          <planeGeometry args={[1.08, 1.24]} />
          <meshPhysicalMaterial
            color="#ffebc2"
            map={glassTex}
            emissive="#ffba5c"
            emissiveIntensity={lightsOn ? 1.1 : 0.15}
            roughness={0.08}
            clearcoat={1}
          />
        </mesh>
      )}
      {/* Cross Mullions */}
      <mesh position={[0, 0.06, 0.045]}>
        <boxGeometry args={[0.036, 1.24, 0.03]} />
        <meshStandardMaterial color="#4e3525" />
      </mesh>
      <mesh position={[0, 0.06, 0.045]}>
        <boxGeometry args={[1.08, 0.036, 0.03]} />
        <meshStandardMaterial color="#4e3525" />
      </mesh>
    </group>
  );
};

export const BookstoreBuilding: React.FC = () => {
  const viewSpace = useNookStore((s) => s.viewSpace);
  const cutawayMode = useNookStore((s) => s.cutawayMode);
  const season = useNookStore((s) => s.season);
  const weather = useNookStore((s) => s.weather);
  const timeOfDay = useNookStore((s) => s.timeOfDay);
  const windStrength = useNookStore((s) => s.windStrength);
  const currentSongId = useNookStore((s) => s.currentSongId);
  const setViewSpace = useNookStore((s) => s.setViewSpace);

  const awningRef = useRef<THREE.Group>(null);
  const hangingPlaqueRef = useRef<THREE.Group>(null);
  const entranceDoorLeafRef = useRef<THREE.Group>(null);

  const currentSong = SONG_MAP[currentSongId];
  const isWinter = season === 'winter';
  const { lightsOn } = useMemo(
    () => computeDaylightParams(timeOfDay, weather),
    [timeOfDay, weather]
  );

  // IMPORTANT:
  // In 'outdoor', 'floor1', AND 'floor2', ALL 4 walls & roof remain INTACT so indoor compass viewing
  // sees real reflective glass windows, streetlamps outside, and complete cozy walls on all 4 sides!
  // Only 'dollhouse' (or manual cutaway 'open') cuts away the roof & front-right shell.
  const isCutaway =
    cutawayMode === 'open' || (cutawayMode === 'auto' && viewSpace === 'dollhouse');

  const plasterTex = useMemo(() => createPlasterTexture(), []);
  const stoneTex = useMemo(() => createStoneDadoTexture(), []);
  const roofTex = useMemo(() => createRoofShingleTexture(isWinter), [isWinter]);
  const floorTex = useMemo(() => createWoodPlankTexture(), []);
  const wordmarkTex = useMemo(() => createBoutiqueWordmarkTexture(), []);
  const neonTex = useMemo(() => createWindowNeonTexture(), []);
  const plaqueTex = useMemo(() => createHangingPlaqueTexture(), []);
  const easelTex = useMemo(
    () => createPoeticEaselTexture(currentSong?.title ?? '深夜书店'),
    [currentSong?.title]
  );

  // Flush triangular gable end walls for the enlarged 9.6 × 8.2m building (span z in [-4.12, +4.12])
  const gableGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-4.18, 0);
    shape.lineTo(4.18, 0);
    shape.lineTo(0, 1.92);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: false });
  }, []);

  useEffect(() => () => plasterTex.dispose(), [plasterTex]);
  useEffect(() => () => stoneTex.dispose(), [stoneTex]);
  useEffect(() => () => roofTex.dispose(), [roofTex]);
  useEffect(() => () => floorTex.dispose(), [floorTex]);
  useEffect(() => () => wordmarkTex.dispose(), [wordmarkTex]);
  useEffect(() => () => neonTex.dispose(), [neonTex]);
  useEffect(() => () => plaqueTex.dispose(), [plaqueTex]);
  useEffect(() => () => easelTex.dispose(), [easelTex]);
  useEffect(() => () => gableGeo.dispose(), [gableGeo]);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();
    if (awningRef.current) {
      awningRef.current.rotation.x =
        0.26 + Math.sin(t * (2.0 + windStrength * 2.8)) * windStrength * 0.032;
    }
    if (hangingPlaqueRef.current) {
      hangingPlaqueRef.current.rotation.z =
        Math.sin(t * (1.7 + windStrength * 3.0)) * (0.03 + windStrength * 0.13);
    }
    // Slow, atmospheric hinged inward wooden entrance door swing when stepping into 《深夜书店》!
    const doorSpeed = doorMotionRef.targetOpen > doorMotionRef.currentOpen ? 2.35 : 2.8;
    doorMotionRef.currentOpen = THREE.MathUtils.lerp(
      doorMotionRef.currentOpen,
      doorMotionRef.targetOpen,
      Math.min(1, delta * doorSpeed)
    );
    if (entranceDoorLeafRef.current) {
      entranceDoorLeafRef.current.rotation.y = doorMotionRef.currentOpen * 1.48;
    }
  });

  const woodDark = '#4a3222';
  const woodMid = '#7a5237';
  const woodLight = '#b58458';
  const brassColor = '#c9a362';

  // Exact enlarged footprint: X in [-4.8, +4.8] (9.6m wide), Z in [-4.1, +4.1] (8.2m deep)
  // Floor 1 deck y = 0.30, Floor 2 Loft deck y = 3.30, Roof base y = 5.95
  return (
    <group>
      {/* ==================== STEPPED STONE FOUNDATION & OAK FLOOR ==================== */}
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <boxGeometry args={[9.96, 0.14, 8.56]} />
        <meshStandardMaterial color="#877d73" roughness={0.9} />
      </mesh>
      {/* Wide Entry Stone Threshold Steps */}
      <mesh position={[2.85, 0.2, 4.46]} castShadow receiveShadow>
        <boxGeometry args={[2.0, 0.1, 0.52]} />
        <meshStandardMaterial color="#bfb4a6" roughness={0.86} />
      </mesh>
      {/* Enlarged Interior Oak Plank Floor (9.4 × 8.0) */}
      <mesh position={[0, 0.3, 0]} receiveShadow>
        <boxGeometry args={[9.44, 0.04, 8.04]} />
        <meshStandardMaterial map={floorTex} roughness={0.68} />
      </mesh>
      {/* Cozy Center Woven Literary Rug */}
      <mesh position={[0.15, 0.325, 0.72]} receiveShadow>
        <boxGeometry args={[4.4, 0.02, 3.0]} />
        <meshStandardMaterial color="#a66052" roughness={0.96} />
      </mesh>
      <mesh position={[0.15, 0.333, 0.72]} receiveShadow>
        <boxGeometry args={[3.88, 0.015, 2.5]} />
        <meshStandardMaterial color="#e0ccb0" roughness={0.96} />
      </mesh>

      {/* ==================== NORTH (-Z) & WEST (-X) PERMANENT WALLS ==================== */}
      {/* North Back Wall (z = -4.10) */}
      <mesh position={[0, 3.12, -4.1]} castShadow receiveShadow>
        <boxGeometry args={[9.72, 5.66, 0.24]} />
        <meshStandardMaterial map={plasterTex} roughness={0.88} />
      </mesh>
      {/* North Exterior Stone Dado & Timber Belt & Arched Windows */}
      <mesh position={[0, 0.76, -4.24]} receiveShadow>
        <boxGeometry args={[9.78, 0.98, 0.05]} />
        <meshStandardMaterial map={stoneTex} roughness={0.9} />
      </mesh>
      <mesh position={[0, 3.45, -4.24]}>
        <boxGeometry args={[9.92, 0.14, 0.14]} />
        <meshStandardMaterial color={woodDark} roughness={0.8} />
      </mesh>
      <ArchedBoutiqueWindow position={[-2.5, 4.72, -4.23]} rotationY={Math.PI} lightsOn={lightsOn} />
      <ArchedBoutiqueWindow position={[2.5, 4.72, -4.23]} rotationY={Math.PI} lightsOn={lightsOn} />
      {/* North Interior Wainscoting */}
      <mesh position={[0, 0.88, -3.96]} receiveShadow>
        <boxGeometry args={[9.4, 1.12, 0.05]} />
        <meshStandardMaterial color={woodMid} roughness={0.8} />
      </mesh>

      {/* West Left Wall (x = -4.80) */}
      <mesh position={[-4.8, 3.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.24, 5.66, 8.36]} />
        <meshStandardMaterial map={plasterTex} roughness={0.88} />
      </mesh>
      <mesh position={[-4.94, 0.76, 0]} receiveShadow>
        <boxGeometry args={[0.06, 0.98, 8.4]} />
        <meshStandardMaterial map={stoneTex} roughness={0.9} />
      </mesh>
      <mesh position={[-4.94, 3.45, 0]}>
        <boxGeometry args={[0.14, 0.14, 8.46]} />
        <meshStandardMaterial color={woodDark} roughness={0.8} />
      </mesh>
      <ArchedBoutiqueWindow position={[-4.93, 4.72, -1.85]} rotationY={-Math.PI / 2} lightsOn={lightsOn} />
      <ArchedBoutiqueWindow position={[-4.93, 4.72, 1.85]} rotationY={-Math.PI / 2} lightsOn={lightsOn} />
      <mesh position={[-4.66, 0.88, 0]} receiveShadow>
        <boxGeometry args={[0.05, 1.12, 8.04]} />
        <meshStandardMaterial color={woodMid} roughness={0.8} />
      </mesh>

      {/* Exterior Cute "Street Book Exchange" Box on West Wall */}
      <group position={[-4.96, 1.75, 1.65]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.2, 0.9, 0.22]} />
          <meshStandardMaterial color={woodDark} roughness={0.82} />
        </mesh>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} position={[-0.44 + i * 0.125, -0.1, 0.09]}>
            <boxGeometry args={[0.08, 0.36 + (i % 3) * 0.04, 0.13]} />
            <meshStandardMaterial
              color={['#5c788a', '#9c5c4b', '#5d7a64', '#b89458', '#6c5a7a'][i % 5]}
              roughness={0.85}
            />
          </mesh>
        ))}
        <mesh position={[0, 0.56, 0.15]}>
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshStandardMaterial
            color="#fff2cc"
            emissive="#ffbb55"
            emissiveIntensity={lightsOn ? 2.0 : 0}
            toneMapped={!lightsOn}
          />
        </mesh>
      </group>

      {/* Structural Corner Timber Pilasters */}
      {[
        [-4.8, -4.1],
        [4.8, -4.1],
        [-4.8, 4.1],
      ].map(([px, pz], idx) => (
        <group key={idx} position={[px, 0, pz]}>
          <mesh position={[0, 3.12, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.32, 5.72, 0.32]} />
            <meshStandardMaterial color={woodDark} roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.44, 0]}>
            <boxGeometry args={[0.38, 0.34, 0.38]} />
            <meshStandardMaterial color="#b8ada0" roughness={0.88} />
          </mesh>
        </group>
      ))}

      {/* ==================== FLOOR 2 SPACIOUS MEZZANINE LOFT & OPEN ARCHITECTURAL STAIRWELL ==================== */}
      {/* Main Loft Slab spanning East+Center (x in [-3.56, +4.68], z in [-4.02, -0.42]) leaving real open stairwell above stairs! */}
      <mesh position={[0.56, 3.28, -2.22]} castShadow receiveShadow>
        <boxGeometry args={[8.24, 0.18, 3.6]} />
        <meshStandardMaterial map={floorTex} roughness={0.74} />
      </mesh>
      {/* North-West Top Stair Landing Slab behind top Step 9 (x in [-4.68, -3.56], z in [-4.02, -2.78]) */}
      <mesh position={[-4.12, 3.28, -3.4]} castShadow receiveShadow>
        <boxGeometry args={[1.12, 0.18, 1.24]} />
        <meshStandardMaterial map={floorTex} roughness={0.74} />
      </mesh>
      {/* Loft Warm Underside Timber Beams (gorgeous when looking around Floor 1!) */}
      {[-3.48, -1.6, 0, 1.6, 3.2].map((bx) => (
        <mesh key={bx} position={[bx, 3.14, -2.22]}>
          <boxGeometry args={[0.14, 0.14, 3.56]} />
          <meshStandardMaterial color={woodDark} roughness={0.82} />
        </mesh>
      ))}
      <mesh position={[0.56, 3.14, -0.46]} castShadow>
        <boxGeometry args={[8.24, 0.16, 0.18]} />
        <meshStandardMaterial color={woodDark} roughness={0.8} />
      </mesh>
      {/* Loft Wooden Balustrade overlooking Floor 1 Atrium + Stairwell Side Guard Rail */}
      <mesh position={[0.56, 4.02, -0.46]} castShadow>
        <boxGeometry args={[8.22, 0.08, 0.1]} />
        <meshStandardMaterial color={woodDark} roughness={0.78} />
      </mesh>
      <mesh position={[-3.56, 4.02, -1.62]} castShadow>
        <boxGeometry args={[0.1, 0.08, 2.34]} />
        <meshStandardMaterial color={woodDark} roughness={0.78} />
      </mesh>
      {[-2.74, -2.0, -1.24, -0.48].map((sz) => (
        <mesh key={sz} position={[-3.56, 3.68, sz]} castShadow>
          <cylinderGeometry args={[0.028, 0.028, 0.66, 8]} />
          <meshStandardMaterial color={woodLight} roughness={0.8} />
        </mesh>
      ))}
      {[-2.8, -2.0, -1.2, -0.4, 0.4, 1.2, 2.0, 2.8, 3.6, 4.4].map((bx) => (
        <mesh key={bx} position={[bx, 3.68, -0.46]} castShadow>
          <cylinderGeometry args={[0.028, 0.028, 0.66, 8]} />
          <meshStandardMaterial color={woodLight} roughness={0.8} />
        </mesh>
      ))}
      {/* Cascading Ivy Plants on Loft Railing Ends */}
      {[-2.5, 3.6].map((ix, i) => (
        <group key={i} position={[ix, 3.46, -0.38]}>
          <mesh position={[0, 0.06, -0.08]}>
            <cylinderGeometry args={[0.13, 0.1, 0.2, 10]} />
            <meshStandardMaterial color="#b56c4e" roughness={0.85} />
          </mesh>
          {[0, 1, 2, 3].map((leaf) => (
            <mesh key={leaf} position={[(leaf - 1.5) * 0.075, -0.05 - leaf * 0.13, 0.09]}>
              <sphereGeometry args={[0.07, 8, 8]} />
              <meshStandardMaterial color={leaf % 2 === 0 ? '#4f8259' : '#689c70'} roughness={0.85} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Grand Wooden Staircase climbing cleanly up to Floor 2 along West-Back (clear of Coffee Bar!) */}
      <group position={[-4.08, 0.3, -2.05]}>
        {[-0.48, 0.48].map((sx) => (
          <mesh key={sx} position={[sx, 1.48, 0.22]} rotation={[-0.68, 0, 0]} castShadow>
            <boxGeometry args={[0.08, 3.8, 0.16]} />
            <meshStandardMaterial color={woodDark} roughness={0.82} />
          </mesh>
        ))}
        {Array.from({ length: 10 }, (_, i) => (
          <mesh key={i} position={[0, i * 0.295 + 0.14, 1.48 - i * 0.26]} castShadow receiveShadow>
            <boxGeometry args={[0.94, 0.09, 0.28]} />
            <meshStandardMaterial color={woodLight} roughness={0.78} />
          </mesh>
        ))}
      </group>

      {/* ==================== CUTAWAY-AWARE EAST (+X) & SOUTH (+Z) FACADES + ROOF ==================== */}
      {!isCutaway && (
        <group>
          {/* Front-Right Corner Pilaster */}
          <group position={[4.8, 0, 4.1]}>
            <mesh position={[0, 3.12, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.32, 5.72, 0.32]} />
              <meshStandardMaterial color={woodDark} roughness={0.82} />
            </mesh>
            <mesh position={[0, 0.44, 0]}>
              <boxGeometry args={[0.38, 0.34, 0.38]} />
              <meshStandardMaterial color="#b8ada0" roughness={0.88} />
            </mesh>
          </group>

          {/* Horizontal Timber Belt Course */}
          <mesh position={[0, 3.45, 4.24]} castShadow>
            <boxGeometry args={[9.92, 0.14, 0.16]} />
            <meshStandardMaterial color={woodDark} roughness={0.8} />
          </mesh>
          <mesh position={[4.94, 3.45, 0]} castShadow>
            <boxGeometry args={[0.16, 0.14, 8.46]} />
            <meshStandardMaterial color={woodDark} roughness={0.8} />
          </mesh>

          {/* ==================== EAST FACADE (x = +4.80) — GLOSSY GLASS + SOLID POSTER PIERS ==================== */}
          <mesh position={[4.8, 0.76, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 0.98, 8.24]} />
            <meshStandardMaterial map={stoneTex} roughness={0.9} />
          </mesh>
          {/* Upper East Wall with Real Cut-Out Mezzanine Window Opening at z in [1.15, 2.55], y in [4.05, 5.38]! */}
          <mesh position={[4.8, 4.72, -1.48]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 2.48, 5.28]} />
            <meshStandardMaterial map={plasterTex} roughness={0.88} />
          </mesh>
          <mesh position={[4.8, 4.72, 3.34]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 2.48, 1.56]} />
            <meshStandardMaterial map={plasterTex} roughness={0.88} />
          </mesh>
          <mesh position={[4.8, 3.76, 1.85]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 0.58, 1.42]} />
            <meshStandardMaterial map={plasterTex} roughness={0.88} />
          </mesh>
          <mesh position={[4.8, 5.66, 1.85]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 0.6, 1.42]} />
            <meshStandardMaterial map={plasterTex} roughness={0.88} />
          </mesh>
          {/* Solid North-East & South-East Architectural Piers backing the News Pinboard & Poster! */}
          <mesh position={[4.8, 2.34, -2.95]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 2.26, 2.1]} />
            <meshStandardMaterial map={plasterTex} roughness={0.88} />
          </mesh>
          <mesh position={[4.8, 2.34, 3.32]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 2.26, 1.48]} />
            <meshStandardMaterial map={plasterTex} roughness={0.88} />
          </mesh>
          {/* Glossy Reflective Cartoon Glass Wall on East Cafe Center (z in [-1.9, +2.58]) */}
          <ReflectiveGlassPane args={[0.05, 2.22, 4.48]} position={[4.8, 2.34, 0.34]} />
          {[-0.4, 1.1].map((wz) => (
            <mesh key={wz} position={[4.8, 2.34, wz]}>
              <boxGeometry args={[0.12, 2.26, 0.085]} />
              <meshStandardMaterial color={woodDark} roughness={0.8} />
            </mesh>
          ))}
          <group position={[5.04, 1.18, 0.34]} rotation={[0, Math.PI / 2, 0]}>
            <WindowFlowerBox position={[-1.1, 0, 0]} width={1.9} season={season} />
            <WindowFlowerBox position={[1.1, 0, 0]} width={1.9} season={season} />
          </group>
          <ArchedBoutiqueWindow
            position={[4.93, 4.72, -1.85]}
            rotationY={Math.PI / 2}
            lightsOn={lightsOn}
            seeThrough={viewSpace === 'floor2'}
          />
          <ArchedBoutiqueWindow
            position={[4.93, 4.72, 1.85]}
            rotationY={Math.PI / 2}
            lightsOn={lightsOn}
            seeThrough={viewSpace === 'floor2'}
          />

          {/* ==================== SOUTH FRONT FACADE (z = +4.10) — VIRAL BOUTIQUE CAFE & BOOKSHOP ==================== */}
          {/* Lower Stone Dado under Front Showcase & Coffee Window (flush to left door jamb x = 2.02) */}
          <mesh position={[-1.37, 0.76, 4.1]} castShadow receiveShadow>
            <boxGeometry args={[6.78, 0.98, 0.24]} />
            <meshStandardMaterial map={stoneTex} roughness={0.9} />
          </mesh>
          {/* Narrow Plaster Mullion Pier sealing storefront window (x=1.74) to left door jamb (x=2.02) */}
          <mesh position={[1.88, 2.365, 4.1]} castShadow receiveShadow>
            <boxGeometry args={[0.28, 2.23, 0.24]} />
            <meshStandardMaterial map={plasterTex} roughness={0.88} />
          </mesh>
          {/* Plaster Transom Header Strip sealing above entrance door frame (y in [3.16, 3.48]) */}
          <mesh position={[2.85, 3.32, 4.1]} castShadow receiveShadow>
            <boxGeometry args={[1.7, 0.32, 0.24]} />
            <meshStandardMaterial map={plasterTex} roughness={0.88} />
          </mesh>
          {/* Solid South-East Ground-Floor Pier (x in [3.68, 4.66]) — Stone Dado + Cream Plaster + Cedar Slats + Vintage Sconce */}
          <group>
            <mesh position={[4.17, 0.76, 4.1]} castShadow receiveShadow>
              <boxGeometry args={[0.98, 0.98, 0.24]} />
              <meshStandardMaterial map={stoneTex} roughness={0.9} />
            </mesh>
            {/* Refined Warm Limestone Sill Molding between Stone Dado & Upper Plaster */}
            <mesh position={[4.17, 1.26, 4.11]} castShadow receiveShadow>
              <boxGeometry args={[0.98, 0.055, 0.27]} />
              <meshStandardMaterial color="#d1c5b4" roughness={0.86} />
            </mesh>
            {isWinter && (
              <mesh position={[4.17, 1.3, 4.21]}>
                <boxGeometry args={[0.92, 0.032, 0.075]} />
                <meshStandardMaterial color="#f5faff" roughness={0.88} />
              </mesh>
            )}
            <mesh position={[4.17, 2.365, 4.1]} castShadow receiveShadow>
              <boxGeometry args={[0.98, 2.23, 0.24]} />
              <meshStandardMaterial map={plasterTex} roughness={0.88} />
            </mesh>
            {/* Vertical Cedar Accent Slats aligned cleanly with 2nd-floor slat grid (x = 4.05, 4.21, 4.37, 4.53) */}
            {[4.05, 4.21, 4.37, 4.53].map((sx) => (
              <mesh key={sx} position={[sx, 2.35, 4.235]} castShadow>
                <boxGeometry args={[0.075, 2.02, 0.05]} />
                <meshStandardMaterial color="#8c5f3f" roughness={0.78} />
              </mesh>
            ))}
            {/* Vintage Warm-Glow Brass & Matte-Bronze Outdoor Entrance Wall Sconce */}
            <group position={[4.29, 2.48, 4.265]}>
              <mesh castShadow>
                <boxGeometry args={[0.14, 0.24, 0.036]} />
                <meshStandardMaterial color="#2a2d34" metalness={0.55} roughness={0.42} />
              </mesh>
              <mesh position={[0, 0.04, 0.075]} castShadow>
                <boxGeometry args={[0.03, 0.03, 0.14]} />
                <meshStandardMaterial color={brassColor} metalness={0.78} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.035, 0.145]} castShadow>
                <coneGeometry args={[0.135, 0.078, 16]} />
                <meshStandardMaterial color="#272b33" metalness={0.6} roughness={0.38} />
              </mesh>
              <mesh position={[0, -0.045, 0.145]}>
                <sphereGeometry args={[0.072, 14, 14]} />
                <meshStandardMaterial
                  color="#fff4d6"
                  emissive="#ffbd59"
                  emissiveIntensity={lightsOn ? 2.5 : 0.28}
                  toneMapped={!lightsOn}
                  roughness={0.22}
                />
              </mesh>
              <mesh position={[0, -0.125, 0.145]}>
                <sphereGeometry args={[0.02, 8, 8]} />
                <meshStandardMaterial color={brassColor} metalness={0.8} roughness={0.26} />
              </mesh>
              {isWinter && (
                <mesh position={[0, 0.072, 0.145]} scale={[1.3, 0.36, 1.3]}>
                  <sphereGeometry args={[0.072, 10, 8]} />
                  <meshStandardMaterial color="#f6fbff" roughness={0.86} />
                </mesh>
              )}
            </group>
          </group>
          {/* Upper South Facade with Real 6.8m Panoramic Loft Clerestory Window (x in [-3.65, +3.25], y in [3.76, 4.86])! */}
          {/* Top plaster frieze backing the backlit 《深夜书店》 wordmark (y in [4.86, 5.96]) */}
          <mesh position={[0, 5.41, 4.1]} castShadow receiveShadow>
            <boxGeometry args={[9.64, 1.1, 0.24]} />
            <meshStandardMaterial map={plasterTex} roughness={0.88} />
          </mesh>
          {/* Lower spandrel sill band between Floor 1 & Floor 2 glass (y in [3.48, 3.76]) */}
          <mesh position={[0, 3.62, 4.1]} castShadow receiveShadow>
            <boxGeometry args={[9.64, 0.28, 0.24]} />
            <meshStandardMaterial map={plasterTex} roughness={0.88} />
          </mesh>
          {/* Left & Right Solid Corner Piers (right pier backs exterior vertical cedar slats!) */}
          <mesh position={[-4.24, 4.31, 4.1]} castShadow receiveShadow>
            <boxGeometry args={[1.18, 1.12, 0.24]} />
            <meshStandardMaterial map={plasterTex} roughness={0.88} />
          </mesh>
          <mesh position={[4.04, 4.31, 4.1]} castShadow receiveShadow>
            <boxGeometry args={[1.58, 1.12, 0.24]} />
            <meshStandardMaterial map={plasterTex} roughness={0.88} />
          </mesh>
          {/* Real See-Through Reflective Panoramic Loft Window Glass + Warm Walnut Mullions */}
          <ReflectiveGlassPane args={[6.9, 1.1, 0.05]} position={[-0.2, 4.31, 4.1]} />
          <mesh position={[-0.2, 4.86, 4.1]}>
            <boxGeometry args={[6.96, 0.07, 0.16]} />
            <meshStandardMaterial color={woodDark} roughness={0.78} />
          </mesh>
          <mesh position={[-0.2, 3.76, 4.1]}>
            <boxGeometry args={[6.96, 0.07, 0.18]} />
            <meshStandardMaterial color={woodDark} roughness={0.78} />
          </mesh>
          {[-3.65, -2.25, -0.88, 0.5, 1.88, 3.25].map((mx) => (
            <mesh key={mx} position={[mx, 4.31, 4.1]}>
              <boxGeometry args={[0.075, 1.12, 0.14]} />
              <meshStandardMaterial color={woodDark} roughness={0.8} />
            </mesh>
          ))}
          {/* Cozy Hanging Warm Brass Loft Atrium Chandelier (visible across Floor 2 Panorama!) */}
          <group position={[0.45, 5.18, 1.35]}>
            <mesh position={[0, 0.65, 0]}>
              <cylinderGeometry args={[0.014, 0.014, 1.3, 8]} />
              <meshStandardMaterial color={woodDark} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.62, 0.022, 8, 28]} />
              <meshStandardMaterial color={brassColor} metalness={0.8} roughness={0.28} />
            </mesh>
            {Array.from({ length: 6 }, (_, i) => {
              const ang = (i / 6) * Math.PI * 2;
              return (
                <group key={i} position={[Math.cos(ang) * 0.62, 0.05, Math.sin(ang) * 0.62]}>
                  <mesh position={[0, -0.02, 0]}>
                    <cylinderGeometry args={[0.024, 0.032, 0.05, 10]} />
                    <meshStandardMaterial color={brassColor} metalness={0.82} roughness={0.25} />
                  </mesh>
                  <mesh position={[0, 0.05, 0]}>
                    <sphereGeometry args={[0.068, 12, 12]} />
                    <meshStandardMaterial
                      color="#fff5da"
                      emissive="#ffbf5c"
                      emissiveIntensity={lightsOn ? 2.2 : 0.35}
                      toneMapped={!lightsOn}
                    />
                  </mesh>
                </group>
              );
            })}
          </group>
          {/* Sculptural Vertical Cedar Slat Feature Band on Front-Right ("网红" Architectural Accent!) */}
          <group position={[4.05, 4.72, 4.24]}>
            {Array.from({ length: 7 }, (_, i) => (
              <mesh key={i} position={[-0.48 + i * 0.16, 0, 0]} castShadow>
                <boxGeometry args={[0.075, 2.38, 0.06]} />
                <meshStandardMaterial color="#8c5f3f" roughness={0.78} />
              </mesh>
            ))}
          </group>

          {/* Glossy Reflective Front Storefront Glass */}
          <ReflectiveGlassPane args={[6.28, 2.22, 0.05]} position={[-1.45, 2.34, 4.1]} />
          {[-3.45, -1.65, 0.15, 1.72].map((wx) => (
            <mesh key={wx} position={[wx, 2.34, 4.1]}>
              <boxGeometry args={[0.095, 2.26, 0.13]} />
              <meshStandardMaterial color={woodDark} roughness={0.8} />
            </mesh>
          ))}

          {/* Instagrammable Front-Left "Coffee To-Go" Pass-Through Counter Ledge & Two Cute Bar Stools! */}
          <group position={[-2.55, 1.24, 4.46]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[1.82, 0.09, 0.48]} />
              <meshStandardMaterial color="#b88456" roughness={0.72} />
            </mesh>
            {/* Tiny Take-Out Coffee Cup sitting on ledge */}
            <mesh position={[0.45, 0.11, 0.02]} castShadow>
              <cylinderGeometry args={[0.052, 0.04, 0.13, 12]} />
              <meshStandardMaterial color="#fff6e6" roughness={0.5} />
            </mesh>
            <mesh position={[0.45, 0.12, 0.02]}>
              <cylinderGeometry args={[0.054, 0.048, 0.05, 12]} />
              <meshStandardMaterial color="#6a8a78" roughness={0.8} />
            </mesh>
            {/* Two Cute Round Bar Stools cleanly grounded on stone plaza under Coffee Window */}
            {[-0.5, 0.5].map((sx) => (
              <group key={sx} position={[sx, -1.055, 0.36]}>
                <mesh position={[0, 0.64, 0]} castShadow>
                  <cylinderGeometry args={[0.19, 0.17, 0.06, 14]} />
                  <meshStandardMaterial color="#b57d50" roughness={0.75} />
                </mesh>
                <mesh position={[0, 0.32, 0]} castShadow>
                  <cylinderGeometry args={[0.03, 0.04, 0.64, 8]} />
                  <meshStandardMaterial color="#2b313d" metalness={0.55} roughness={0.45} />
                </mesh>
                <mesh position={[0, 0.02, 0]}>
                  <cylinderGeometry args={[0.14, 0.16, 0.04, 12]} />
                  <meshStandardMaterial color="#2b313d" metalness={0.55} roughness={0.45} />
                </mesh>
              </group>
            ))}
          </group>

          {/* Flower Boxes under Right-Half Front Showcase Window */}
          <WindowFlowerBox position={[-0.65, 1.18, 4.34]} width={1.65} season={season} />
          <WindowFlowerBox position={[0.98, 1.18, 4.34]} width={1.4} season={season} />

          {/* Hanging Warm Glowing Window Neon Script Ornament inside Front Glass! */}
          <mesh position={[-0.65, 2.55, 3.92]}>
            <planeGeometry args={[1.65, 1.02]} />
            <meshBasicMaterial
              map={neonTex}
              transparent
              opacity={lightsOn ? 0.95 : 0.32}
              toneMapped={false}
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* Hinged Wooden & Glass Entrance Door (swings smoothly OPEN inward when entering Floor 1!) */}
          <group position={[2.85, 1.72, 4.12]}>
            {/* Static Outer Door Jambs & Header Frame (real open walk-through doorway!) */}
            <mesh position={[-0.79, 0, 0]} castShadow>
              <boxGeometry args={[0.12, 2.86, 0.22]} />
              <meshStandardMaterial color={woodDark} roughness={0.78} />
            </mesh>
            <mesh position={[0.79, 0, 0]} castShadow>
              <boxGeometry args={[0.12, 2.86, 0.22]} />
              <meshStandardMaterial color={woodDark} roughness={0.78} />
            </mesh>
            <mesh position={[0, 1.38, 0]} castShadow>
              <boxGeometry args={[1.7, 0.14, 0.22]} />
              <meshStandardMaterial color={woodDark} roughness={0.78} />
            </mesh>
            {/* Hinged Door Leaf pivoted at right jamb (+0.73) swinging cleanly inward (+Y rotation)! */}
            <group
              ref={entranceDoorLeafRef}
              position={[0.73, 0, 0]}
              onClick={(e) => {
                if (viewSpace === 'outdoor') {
                  e.stopPropagation();
                  setViewSpace('floor1', 'W');
                }
              }}
              onPointerOver={() => {
                if (viewSpace === 'outdoor') document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                document.body.style.cursor = 'auto';
              }}
            >
              <mesh position={[-0.73, -0.88, 0]} castShadow>
                <boxGeometry args={[1.44, 0.98, 0.11]} />
                <meshStandardMaterial color={woodDark} roughness={0.76} />
              </mesh>
              <mesh position={[-0.73, 1.24, 0]} castShadow>
                <boxGeometry args={[1.44, 0.22, 0.11]} />
                <meshStandardMaterial color={woodDark} roughness={0.76} />
              </mesh>
              <mesh position={[-1.38, 0.36, 0]} castShadow>
                <boxGeometry args={[0.14, 1.6, 0.11]} />
                <meshStandardMaterial color={woodDark} roughness={0.76} />
              </mesh>
              <mesh position={[-0.08, 0.36, 0]} castShadow>
                <boxGeometry args={[0.14, 1.6, 0.11]} />
                <meshStandardMaterial color={woodDark} roughness={0.76} />
              </mesh>
              <ReflectiveGlassPane args={[1.16, 1.54, 0.05]} position={[-0.73, 0.36, 0.01]} />
              <mesh position={[-0.73, 0.36, 0.06]}>
                <boxGeometry args={[0.04, 1.54, 0.02]} />
                <meshStandardMaterial color={woodDark} />
              </mesh>
              <mesh position={[-0.73, 0.36, 0.06]}>
                <boxGeometry args={[1.16, 0.04, 0.02]} />
                <meshStandardMaterial color={woodDark} />
              </mesh>
              <mesh position={[-1.23, -0.1, 0.09]}>
                <cylinderGeometry args={[0.022, 0.022, 0.32, 10]} />
                <meshStandardMaterial color={brassColor} metalness={0.82} roughness={0.24} />
              </mesh>
              <mesh position={[-1.23, -0.1, -0.09]}>
                <cylinderGeometry args={[0.022, 0.022, 0.32, 10]} />
                <meshStandardMaterial color={brassColor} metalness={0.82} roughness={0.24} />
              </mesh>
            </group>
          </group>
          <EntranceFloralArch position={[2.85, 0.25, 4.18]} season={season} lightsOn={lightsOn} />

          {/* ==================== VIRAL INTEGRATED FACADE WORDMARK (BACKLIT CHANNEL CALLIGRAPHY!) ==================== */}
          <group position={[-1.25, 5.42, 4.26]}>
            <mesh position={[0, 0, 0.01]}>
              <planeGeometry args={[4.75, 1.12]} />
              <meshStandardMaterial
                map={wordmarkTex}
                transparent
                alphaTest={0.04}
                emissiveMap={wordmarkTex}
                emissive={lightsOn ? '#ffe4ad' : '#3a2f26'}
                emissiveIntensity={lightsOn ? 1.45 : 0.15}
                toneMapped={!lightsOn}
                roughness={0.4}
              />
            </mesh>
          </group>

          {/* Upper Loft Boutique Arched Windows (cleanly placed below the integrated wordmark!) */}
          <ArchedBoutiqueWindow
            position={[-3.15, 4.28, 4.24]}
            lightsOn={lightsOn}
            seeThrough={viewSpace === 'floor2'}
          />
          <ArchedBoutiqueWindow
            position={[-1.35, 4.28, 4.24]}
            lightsOn={lightsOn}
            seeThrough={viewSpace === 'floor2'}
          />
          <ArchedBoutiqueWindow
            position={[0.45, 4.28, 4.24]}
            lightsOn={lightsOn}
            seeThrough={viewSpace === 'floor2'}
          />
          <ArchedBoutiqueWindow
            position={[2.45, 4.28, 4.24]}
            lightsOn={lightsOn}
            seeThrough={viewSpace === 'floor2'}
          />

          {/* Cute Wrought-Iron Juliet Balcony under the Center-Left Loft Window */}
          <group position={[-1.35, 3.66, 4.58]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[1.65, 0.09, 0.54]} />
              <meshStandardMaterial color={woodDark} roughness={0.82} />
            </mesh>
            <mesh position={[0, 0.48, 0.23]}>
              <boxGeometry args={[1.65, 0.04, 0.04]} />
              <meshStandardMaterial color="#272c36" metalness={0.6} roughness={0.4} />
            </mesh>
            {[-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].map((rx) => (
              <mesh key={rx} position={[rx, 0.25, 0.23]}>
                <cylinderGeometry args={[0.013, 0.013, 0.44, 6]} />
                <meshStandardMaterial color="#272c36" metalness={0.6} roughness={0.4} />
              </mesh>
            ))}
            <mesh position={[0.52, 0.15, 0]}>
              <cylinderGeometry args={[0.1, 0.08, 0.18, 10]} />
              <meshStandardMaterial color="#b36d52" roughness={0.85} />
            </mesh>
            <mesh position={[0.52, 0.32, 0]}>
              <sphereGeometry args={[0.15, 10, 10]} />
              <meshStandardMaterial color="#588a62" roughness={0.88} />
            </mesh>
          </group>

          {/* Soft Sage-Green & Oat-Cream Scalloped Linen Awning over Take-Out & Front Window */}
          <group ref={awningRef} position={[-1.55, 3.5, 4.26]} rotation={[0.26, 0, 0]}>
            {Array.from({ length: 14 }, (_, i) => (
              <group key={i} position={[-2.925 + i * 0.45, 0, 0.5]}>
                <mesh castShadow>
                  <boxGeometry args={[0.45, 0.06, 1.04]} />
                  <meshStandardMaterial
                    color={i % 2 === 0 ? '#557063' : '#f2eadc'}
                    roughness={0.9}
                  />
                </mesh>
                <mesh position={[0, -0.09, 0.51]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.225, 0.225, 0.04, 12, 1, false, 0, Math.PI]} />
                  <meshStandardMaterial
                    color={i % 2 === 0 ? '#557063' : '#f2eadc'}
                    roughness={0.9}
                  />
                </mesh>
              </group>
            ))}
            {isWinter && (
              <group>
                {/* Thick fluffy snow blanket piled on top of striped café awning + scalloped overhanging snow edge */}
                <mesh position={[0, 0.11, 0.49]} castShadow receiveShadow>
                  <boxGeometry args={[6.42, 0.14, 1.06]} />
                  <meshStandardMaterial color="#f5faff" roughness={0.88} />
                </mesh>
                <mesh position={[0, 0.11, 1.02]} rotation={[0, 0, Math.PI / 2]}>
                  <capsuleGeometry args={[0.085, 6.26, 6, 12]} />
                  <meshStandardMaterial color="#ffffff" roughness={0.86} />
                </mesh>
              </group>
            )}
          </group>

          <WarmFairyLights lightsOn={lightsOn} />

          {/* Soft Washi-Paper Glowing Hanging Corner Lantern Plaque */}
          <group position={[4.94, 4.08, 3.72]}>
            <mesh position={[0.32, 0.48, 0]}>
              <boxGeometry args={[0.68, 0.04, 0.04]} />
              <meshStandardMaterial color="#272c36" metalness={0.65} roughness={0.4} />
            </mesh>
            <group ref={hangingPlaqueRef} position={[0.44, 0.44, 0]}>
              <mesh position={[0, -0.5, 0]} castShadow>
                <boxGeometry args={[0.56, 0.94, 0.06]} />
                <meshStandardMaterial color="#7a573d" roughness={0.78} />
              </mesh>
              <mesh position={[0, -0.5, 0.035]}>
                <planeGeometry args={[0.5, 0.88]} />
                <meshStandardMaterial
                  map={plaqueTex}
                  emissiveMap={plaqueTex}
                  emissive={lightsOn ? '#ffebc2' : '#000000'}
                  emissiveIntensity={lightsOn ? 0.8 : 0}
                />
              </mesh>
              <mesh position={[0, -0.5, -0.035]} rotation={[0, Math.PI, 0]}>
                <planeGeometry args={[0.5, 0.88]} />
                <meshStandardMaterial
                  map={plaqueTex}
                  emissiveMap={plaqueTex}
                  emissive={lightsOn ? '#ffebc2' : '#000000'}
                  emissiveIntensity={lightsOn ? 0.8 : 0}
                />
              </mesh>
            </group>
          </group>

          {/* ==================== CLEAN ENLARGED SHINGLE ROOF + DUAL DORMERS ==================== */}
          <group position={[0, 5.95, 0]}>
            <mesh position={[0, 0.96, -2.3]} rotation={[-0.431, 0, 0]} castShadow receiveShadow>
              <boxGeometry args={[10.58, 0.22, 5.26]} />
              <meshStandardMaterial map={roofTex} roughness={0.86} />
            </mesh>
            <mesh position={[0, 0.96, 2.3]} rotation={[0.431, 0, 0]} castShadow receiveShadow>
              <boxGeometry args={[10.58, 0.22, 5.26]} />
              <meshStandardMaterial map={roofTex} roughness={0.86} />
            </mesh>
            {/* Thick Fluffy Winter Snow Blankets, Rounded Eaves Rolls & Crystal Icicles on Main Roof! */}
            {isWinter && (
              <group>
                <mesh position={[0, 1.13, -2.32]} rotation={[-0.431, 0, 0]} castShadow receiveShadow>
                  <boxGeometry args={[10.76, 0.19, 5.38]} />
                  <meshStandardMaterial color="#f6faff" roughness={0.86} />
                </mesh>
                <mesh position={[0, 1.13, 2.32]} rotation={[0.431, 0, 0]} castShadow receiveShadow>
                  <boxGeometry args={[10.76, 0.19, 5.38]} />
                  <meshStandardMaterial color="#f6faff" roughness={0.86} />
                </mesh>
                {/* Puffy Rounded Snow Cornice Rolls overhanging Front & Back Eaves */}
                {[4.72, -4.72].map((ez) => (
                  <mesh key={ez} position={[0, 0.02, ez]} rotation={[0, 0, Math.PI / 2]} castShadow>
                    <capsuleGeometry args={[0.145, 10.52, 8, 14]} />
                    <meshStandardMaterial color="#ffffff" roughness={0.85} />
                  </mesh>
                ))}
                {/* Glistening Translucent Crystal Icicles along the Front Eave */}
                {[-4.6, -3.7, -2.8, -1.9, -0.9, 0.2, 1.1, 2.0, 3.1, 4.1].map((ix, i) => (
                  <mesh key={ix} position={[ix, -0.22 - (i % 3) * 0.04, 4.74]} rotation={[Math.PI, 0, 0]}>
                    <coneGeometry args={[0.032, 0.24 + (i % 3) * 0.09, 6]} />
                    <meshPhysicalMaterial
                      color="#dff3ff"
                      transparent
                      opacity={0.78}
                      roughness={0.08}
                      clearcoat={1}
                    />
                  </mesh>
                ))}
              </group>
            )}
            {/* Exposed Wooden Rafter Tails underneath Front & Back Eaves */}
            {[-4.4, -3.52, -2.64, -1.76, -0.88, 0, 0.88, 1.76, 2.64, 3.52, 4.4].map((rx) => (
              <React.Fragment key={rx}>
                <mesh position={[rx, -0.04, 4.45]} rotation={[0.431, 0, 0]}>
                  <boxGeometry args={[0.1, 0.14, 0.6]} />
                  <meshStandardMaterial color={woodDark} roughness={0.85} />
                </mesh>
                <mesh position={[rx, -0.04, -4.45]} rotation={[-0.431, 0, 0]}>
                  <boxGeometry args={[0.1, 0.14, 0.6]} />
                  <meshStandardMaterial color={woodDark} roughness={0.85} />
                </mesh>
              </React.Fragment>
            ))}
            {/* Roof Ridge Beam with Brass Finials */}
            <mesh position={[0, 1.98, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[isWinter ? 0.22 : 0.16, isWinter ? 0.22 : 0.16, 10.76, 12]} />
              <meshStandardMaterial color={isWinter ? '#ffffff' : woodDark} roughness={0.82} />
            </mesh>
            {[-5.38, 5.38].map((fx) => (
              <mesh key={fx} position={[fx, 2.04, 0]}>
                <sphereGeometry args={[0.13, 10, 10]} />
                <meshStandardMaterial color={brassColor} metalness={0.72} roughness={0.3} />
              </mesh>
            ))}
            {/* Flush Extruded Gable Walls */}
            <mesh position={[-4.92, -0.02, 0]} rotation={[0, Math.PI / 2, 0]} geometry={gableGeo} castShadow>
              <meshStandardMaterial map={plasterTex} roughness={0.88} />
            </mesh>
            <mesh position={[4.68, -0.02, 0]} rotation={[0, Math.PI / 2, 0]} geometry={gableGeo} castShadow>
              <meshStandardMaterial map={plasterTex} roughness={0.88} />
            </mesh>
            {/* Round Attic Porthole Windows on Both Gables */}
            {[
              { x: 4.94, rotY: Math.PI / 2 },
              { x: -4.94, rotY: -Math.PI / 2 },
            ].map((o, idx) => (
              <group key={idx} position={[o.x, 0.88, 0]} rotation={[0, o.rotY, 0]}>
                <mesh>
                  <torusGeometry args={[0.4, 0.055, 10, 22]} />
                  <meshStandardMaterial color={woodDark} roughness={0.8} />
                </mesh>
                <mesh position={[0, 0, -0.01]}>
                  <circleGeometry args={[0.37, 20]} />
                  <meshStandardMaterial
                    color="#ffe9bc"
                    emissive="#ffbb5c"
                    emissiveIntensity={lightsOn ? 1.4 : 0.15}
                    toneMapped={!lightsOn}
                  />
                </mesh>
              </group>
            ))}

            {/* Storybook Roof Dormer Skylight Window */}
            <group position={[2.2, 1.15, 2.15]}>
              <mesh castShadow>
                <boxGeometry args={[1.38, 0.96, 1.28]} />
                <meshStandardMaterial map={plasterTex} roughness={0.88} />
              </mesh>
              <mesh position={[-0.42, 0.68, 0.06]} rotation={[0, 0, 0.56]} castShadow>
                <boxGeometry args={[1.05, 0.1, 1.54]} />
                <meshStandardMaterial map={roofTex} roughness={0.85} />
              </mesh>
              <mesh position={[0.42, 0.68, 0.06]} rotation={[0, 0, -0.56]} castShadow>
                <boxGeometry args={[1.05, 0.1, 1.54]} />
                <meshStandardMaterial map={roofTex} roughness={0.85} />
              </mesh>
              {isWinter && (
                <group>
                  <mesh position={[-0.42, 0.77, 0.06]} rotation={[0, 0, 0.56]} castShadow>
                    <boxGeometry args={[1.12, 0.12, 1.62]} />
                    <meshStandardMaterial color="#f8fbff" roughness={0.86} />
                  </mesh>
                  <mesh position={[0.42, 0.77, 0.06]} rotation={[0, 0, -0.56]} castShadow>
                    <boxGeometry args={[1.12, 0.12, 1.62]} />
                    <meshStandardMaterial color="#f8fbff" roughness={0.86} />
                  </mesh>
                  <mesh position={[0, -0.34, 0.70]}>
                    <boxGeometry args={[0.96, 0.09, 0.16]} />
                    <meshStandardMaterial color="#f5faff" roughness={0.88} />
                  </mesh>
                </group>
              )}
              <mesh position={[0, -0.02, 0.65]}>
                <boxGeometry args={[0.88, 0.64, 0.04]} />
                <meshStandardMaterial color={woodDark} />
              </mesh>
              <mesh position={[0, -0.02, 0.68]}>
                <planeGeometry args={[0.76, 0.52]} />
                <meshStandardMaterial
                  color="#ffebc2"
                  emissive="#ffba5c"
                  emissiveIntensity={lightsOn ? 1.45 : 0.18}
                  toneMapped={!lightsOn}
                />
              </mesh>
            </group>
          </group>
        </group>
      )}

      {/* ==================== POETIC NATURAL-WOOD SIDEWALK STAND ==================== */}
      <group position={[1.15, 0.185, 5.45]} rotation={[0, 0.22, 0]}>
        {isWinter && (
          <mesh position={[0, 1.07, -0.02]} rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.065, 0.76, 6, 10]} />
            <meshStandardMaterial color="#f8fbff" roughness={0.88} />
          </mesh>
        )}
        <mesh position={[0, 0.56, 0.08]} rotation={[-0.14, 0, 0]} castShadow>
          <boxGeometry args={[0.82, 1.06, 0.05]} />
          <meshStandardMaterial color="#9e7452" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.56, -0.14]} rotation={[0.14, 0, 0]} castShadow>
          <boxGeometry args={[0.82, 1.06, 0.05]} />
          <meshStandardMaterial color="#9e7452" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.57, 0.112]} rotation={[-0.14, 0, 0]}>
          <planeGeometry args={[0.7, 0.94]} />
          <meshStandardMaterial map={easelTex} roughness={0.85} />
        </mesh>
      </group>

      {/* Cozy Interior Warm Sanctuary Lighting (Floor 1 + Floor 2) */}
      <pointLight
        position={[0, 2.75, 0.5]}
        color="#ffd28c"
        intensity={lightsOn ? 11.5 : 4.5}
        distance={14}
        decay={1.7}
      />
      <pointLight
        position={[0, 5.35, -1.8]}
        color="#ffdc9e"
        intensity={lightsOn ? 8.5 : 3.5}
        distance={12}
        decay={1.7}
      />
    </group>
  );
};
