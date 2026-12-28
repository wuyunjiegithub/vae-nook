import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ALBUMS, ALBUM_MAP } from '../data/albums';
import { ARTICLES } from '../data/articles';
import { SONGS, SONG_MAP } from '../data/songs';
import { useNookStore } from '../store/useNookStore';
import { getCoverTexture, resolveAlbumCover, resolveSongCover } from '../utils/coverArt';
import {
  createBulletinBoardTexture,
  createCafeMenuTexture,
  getBookSpineTexture,
  getRealPhotoPosterTexture,
} from '../utils/proceduralTextures';
import { soundEngine } from '../utils/soundEngine';
import { GromitCorgi } from './GromitCorgi';
import { StorekeeperCharacter } from './StorekeeperCharacter';
import { VaeEasterEggs } from './VaeEasterEggs';
import { WallLyricsScreen } from './WallLyricsScreen';
import { GongfuTeaSet, XuSongPhotoPillow } from './BoutiqueDecorProps';

/** Clickable Museum-Framed REAL Xu Song Photograph Poster (许嵩实拍写真/专辑摄影海报) */
const VaePhotoPoster: React.FC<{
  imagePath: string;
  captionTitle: string;
  captionSub: string;
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  label: string;
  onClick?: () => void;
}> = ({
  imagePath,
  captionTitle,
  captionSub,
  position,
  rotationY = 0,
  scale = 1,
  label,
  onClick,
}) => {
  const [hovered, setHovered] = useState(false);
  const showInteractionToast = useNookStore((s) => s.showInteractionToast);
  const tex = useMemo(
    () => getRealPhotoPosterTexture(imagePath, captionTitle, captionSub),
    [imagePath, captionTitle, captionSub]
  );

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      scale={scale}
      onClick={(e) => {
        if (!onClick || e.delta > 6 || useNookStore.getState().viewSpace === 'outdoor') return;
        e.stopPropagation();
        onClick();
        showInteractionToast(`🖼 ${label.replace(/\s*·\s*点击.*$/, '')}`);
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
      {/* Walnut Gallery Wood Frame */}
      <mesh castShadow>
        <boxGeometry args={[0.9, 1.12, 0.044]} />
        <meshStandardMaterial color="#4a3222" roughness={0.72} />
      </mesh>
      {/* Subtle Inner Brass Rim */}
      <mesh position={[0, 0, 0.02]}>
        <boxGeometry args={[0.83, 1.05, 0.008]} />
        <meshStandardMaterial color="#c9a362" metalness={0.75} roughness={0.32} />
      </mesh>
      {/* Crisp Real Photograph Gallery Print */}
      <mesh position={[0, 0, 0.027]}>
        <planeGeometry args={[0.8, 1.0]} />
        <meshStandardMaterial
          map={tex}
          emissiveMap={tex}
          emissive="#fff2d6"
          emissiveIntensity={hovered ? 0.34 : 0.12}
          roughness={0.42}
        />
      </mesh>
      {/* Miniature Brass Gallery Picture-Light Bar above Frame */}
      <mesh position={[0, 0.61, 0.09]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.016, 0.016, 0.34, 10]} />
        <meshStandardMaterial color="#c9a362" metalness={0.82} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.59, 0.088]}>
        <boxGeometry args={[0.28, 0.012, 0.02]} />
        <meshStandardMaterial
          color="#fff4d6"
          emissive="#ffca72"
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
};

/** 3D Holographic Projection Emitter Rings & Light Beam around the Selected Album Cover */
const HologramEmitterRig: React.FC<{
  origin: [number, number, number];
  panelPos: [number, number, number];
}> = ({ origin, panelPos }) => {
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const beamRef = useRef<THREE.Mesh>(null);
  const sparksRef = useRef<THREE.Group>(null);

  const beamTransform = useMemo(() => {
    const start = new THREE.Vector3(origin[0], origin[1], origin[2] + 0.2);
    const end = new THREE.Vector3(panelPos[0], panelPos[1], panelPos[2] - 0.08);
    const mid = start.clone().add(end).multiplyScalar(0.5);
    const dir = end.clone().sub(start);
    const len = Math.max(0.2, dir.length());
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize()
    );
    return { mid, len, quat };
  }, [origin, panelPos]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = t * 0.9;
      outerRingRef.current.scale.setScalar(1 + Math.sin(t * 3.2) * 0.035);
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z = -t * 1.45;
    }
    if (beamRef.current) {
      const mat = beamRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.13 + Math.sin(t * 4.5) * 0.04;
    }
    if (sparksRef.current) {
      sparksRef.current.children.forEach((child, idx) => {
        const phase = (t * 0.7 + idx * 0.21) % 1;
        const angle = idx * 1.15 + t * 1.2;
        const rad = 0.34 + phase * 0.16;
        child.position.set(
          Math.cos(angle) * rad,
          Math.sin(angle) * rad * 0.85,
          phase * 0.55
        );
      });
    }
  });

  return (
    <group>
      {/* Dual Counter-Rotating Sci-Fi Hologram Reticle Rings on Selected Album */}
      <group position={[origin[0], origin[1], origin[2] + 0.23]}>
        <mesh ref={outerRingRef}>
          <ringGeometry args={[0.37, 0.395, 36]} />
          <meshBasicMaterial
            color="#38bdf8"
            transparent
            opacity={0.85}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh ref={innerRingRef}>
          <ringGeometry args={[0.32, 0.335, 6]} />
          <meshBasicMaterial
            color="#fcd38a"
            transparent
            opacity={0.78}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        {/* Subtle Floating Cyan Holo-Sparks */}
        <group ref={sparksRef}>
          {Array.from({ length: 10 }, (_, i) => (
            <mesh key={i}>
              <sphereGeometry args={[0.014, 6, 6]} />
              <meshBasicMaterial
                color={i % 2 === 0 ? '#7dd3fc' : '#fde68a'}
                transparent
                opacity={0.85}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* Translucent Holographic Projection Cone connecting Album Cover -> Floating HUD */}
      <mesh
        ref={beamRef}
        position={beamTransform.mid}
        quaternion={beamTransform.quat}
      >
        <cylinderGeometry args={[0.38, 0.16, beamTransform.len, 24, 1, true]} />
        <meshBasicMaterial
          color="#38bdf8"
          transparent
          opacity={0.14}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

/** Physical 3D CD / Single Jewel Case on the Showcase Wall (supports Holographic Hover/Selected float!) */
const CdCaseMesh: React.FC<{
  label: string;
  sublabel: string;
  position: [number, number, number];
  size?: number;
  coverTexture: THREE.CanvasTexture;
  accentColor: string;
  isActive: boolean;
  isHoloSelected?: boolean;
  onSelect: () => void;
}> = ({
  label,
  sublabel,
  position,
  size = 0.52,
  coverTexture,
  accentColor,
  isActive,
  isHoloSelected = false,
  onSelect,
}) => {
  const [hovered, setHovered] = useState(false);
  const isOutdoor = useNookStore((s) => s.viewSpace === 'outdoor');
  const showInteractionToast = useNookStore((s) => s.showInteractionToast);
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const floatY = isHoloSelected ? Math.sin(clock.getElapsedTime() * 2.8) * 0.026 : 0;
    const targetZ = position[2] + (isHoloSelected ? 0.24 : (!isOutdoor && hovered) || isActive ? 0.14 : 0);
    const targetY = position[1] + (isHoloSelected ? 0.045 + floatY : !isOutdoor && hovered ? 0.035 : 0);
    groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, targetZ, 0.16);
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, 0.16);
  });

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={(e) => {
        if (e.delta > 6 || useNookStore.getState().viewSpace === 'outdoor') return;
        e.stopPropagation();
        onSelect();
        showInteractionToast(`💿 《${label}》 · ${sublabel.replace(/\s*·\s*点击.*$/, '')}`);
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
      <mesh castShadow receiveShadow>
        <boxGeometry args={[size, size, 0.05]} />
        <meshStandardMaterial color="#1f2430" roughness={0.32} metalness={0.18} />
      </mesh>
      <mesh position={[0, 0, 0.027]}>
        <planeGeometry args={[size - 0.04, size - 0.04]} />
        <meshStandardMaterial
          map={coverTexture}
          emissiveMap={coverTexture}
          emissive={isHoloSelected ? '#bae6fd' : '#ffe2a8'}
          emissiveIntensity={isHoloSelected ? 0.25 : 0}
          roughness={0.35}
        />
      </mesh>
      {((!isOutdoor && hovered) || isActive || isHoloSelected) && (
        <mesh position={[0, 0, -0.005]}>
          <boxGeometry args={[size + 0.055, size + 0.055, 0.038]} />
          <meshBasicMaterial
            color={isHoloSelected ? '#38bdf8' : accentColor}
            transparent
            opacity={isHoloSelected ? 0.88 : isActive ? 0.72 : 0.45}
          />
        </mesh>
      )}
    </group>
  );
};

/**
 * FLOOR 1 NORTH WALL (z = -3.76): Grand Xu Song Record & Singles Gallery!
 * - Upper 2 rows: ALL 10 Studio Albums & Early EP
 * - Lower row: 12 Featured Standalone Singles (each with its own single cover!)
 * - Side: Two Wooden Flip Crates (40首单曲翻阅箱) + Framed 《深夜书店》 & 《呼吸之野》 Posters
 */
const CdShowcaseWall: React.FC = () => {
  const currentSongId = useNookStore((s) => s.currentSongId);
  const selectedHologramAlbumId = useNookStore((s) => s.selectedHologramAlbumId);
  const setSelectedHologramAlbumId = useNookStore((s) => s.setSelectedHologramAlbumId);
  const selectSong = useNookStore((s) => s.selectSong);
  const setSelectedAlbumFilter = useNookStore((s) => s.setSelectedAlbumFilter);
  const setActiveTab = useNookStore((s) => s.setActiveTab);
  const setArchiveDrawerOpen = useNookStore((s) => s.setArchiveDrawerOpen);
  const showInteractionToast = useNookStore((s) => s.showInteractionToast);

  const currentSong = SONG_MAP[currentSongId];
  const holoAlbum = selectedHologramAlbumId ? ALBUM_MAP[selectedHologramAlbumId] ?? null : null;
  const holoOrigin: [number, number, number] | null = holoAlbum
    ? [-2.1 + holoAlbum.shelfCol * 1.05, holoAlbum.shelfRow === 0 ? 2.15 : 1.36, 0.14]
    : null;
  const holoPanelPos: [number, number, number] | null = holoOrigin
    ? [THREE.MathUtils.clamp(holoOrigin[0], -1.25, 1.25), 1.48, 0.96]
    : null;

  const albumSlots = useMemo(
    () => ALBUMS.map((album) => ({ album, tex: getCoverTexture(resolveAlbumCover(album)) })),
    []
  );

  const featuredSingles = useMemo(() => {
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
    return wanted
      .map((title) => SONGS.find((s) => s.albumId === null && s.title === title))
      .filter((s): s is NonNullable<typeof s> => Boolean(s))
      .map((song) => ({ song, tex: getCoverTexture(resolveSongCover(song)) }));
  }, []);

  return (
    <group position={[0.4, 0.32, -3.74]}>
      {/* Grand 6.2m Walnut & Brass Record Gallery Wall Unit */}
      <mesh position={[0, 1.35, -0.09]} castShadow receiveShadow>
        <boxGeometry args={[6.2, 2.66, 0.34]} />
        <meshStandardMaterial color="#593b28" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.4, 0.03]}>
        <boxGeometry args={[5.94, 2.38, 0.04]} />
        <meshStandardMaterial color="#1f1c22" roughness={0.95} />
      </mesh>
      {/* 3 Brass-Trimmed Gallery Shelves */}
      {[0.28, 1.02, 1.82].map((sy) => (
        <group key={sy} position={[0, sy, 0.14]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[5.96, 0.058, 0.26]} />
            <meshStandardMaterial color="#875a3b" roughness={0.78} />
          </mesh>
          <mesh position={[0, -0.02, 0.132]}>
            <boxGeometry args={[5.96, 0.016, 0.01]} />
            <meshStandardMaterial color="#cca662" metalness={0.75} roughness={0.3} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 2.58, 0.18]}>
        <boxGeometry args={[5.6, 0.045, 0.05]} />
        <meshStandardMaterial
          color="#ffe9bc"
          emissive="#ffbe5c"
          emissiveIntensity={2.0}
          toneMapped={false}
        />
      </mesh>
      <pointLight position={[0, 2.15, 1.25]} color="#ffe2a8" intensity={5.2} distance={6.8} decay={2} />

      {/* Upper 2 Rows: All 10 Albums & Early EP (Click to launch Sci-Fi Holographic Single Tracklist!) */}
      {albumSlots.map(({ album, tex }) => {
        const x = -2.1 + album.shelfCol * 1.05;
        const y = album.shelfRow === 0 ? 2.15 : 1.36;
        const isActive = currentSong?.albumId === album.id;
        const isHoloSelected = selectedHologramAlbumId === album.id;
        return (
          <CdCaseMesh
            key={album.id}
            label={album.title}
            sublabel={`${album.year} 专辑 · 点击展开全息单曲`}
            position={[x, y, 0.14]}
            size={0.56}
            coverTexture={tex}
            accentColor={album.accentColor}
            isActive={isActive}
            isHoloSelected={isHoloSelected}
            onSelect={() => {
              soundEngine.playCdClickSfx();
              setSelectedHologramAlbumId(isHoloSelected ? null : album.id);
              setSelectedAlbumFilter(album.id);
            }}
          />
        );
      })}

      {/* 3D Sci-Fi Holographic Projection Rig (Interactive Tracklist Overlay mounts cleanly at z-30 in App) */}
      {holoAlbum && holoOrigin && holoPanelPos && (
        <HologramEmitterRig origin={holoOrigin} panelPos={holoPanelPos} />
      )}

      {/* Bottom Row: 12 Featured Standalone Singles! */}
      {featuredSingles.map(({ song, tex }, idx) => {
        const x = -2.62 + idx * 0.476;
        const isActive = currentSong?.id === song.id;
        return (
          <CdCaseMesh
            key={song.id}
            label={song.title}
            sublabel={`${song.year} 独立单曲 · 点击播放`}
            position={[x, 0.56, 0.15]}
            size={0.42}
            coverTexture={tex}
            accentColor="#93c5fd"
            isActive={isActive}
            onSelect={() => {
              setSelectedHologramAlbumId(null);
              selectSong(song.id, true);
              setSelectedAlbumFilter('singles');
            }}
          />
        );
      })}

      {/* Right of Record Gallery: Wooden Singles Flip Crate + Framed Real Xu Song Photo Poster */}
      <VaePhotoPoster
        imagePath="/posters/vae-shenyeshudian.jpg"
        captionTitle="许嵩 · 深夜书店"
        captionSub="VAE XU · MIDNIGHT BOOKSTORE"
        position={[3.65, 1.88, -0.14]}
        label="《深夜书店》许嵩真人实拍海报 · 点击播放"
        onClick={() => selectSong('shenyeshudian', true)}
      />

      <group
        position={[3.62, 0, 0.34]}
        onClick={(e) => {
          if (e.delta > 6 || useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          setSelectedAlbumFilter('singles');
          setActiveTab('music');
          setArchiveDrawerOpen(true);
          showInteractionToast('💿 已打开全 40 首独立单曲唱片翻阅箱');
        }}
        onPointerOver={(e) => {
          if (useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.78, 0.68, 0.56]} />
          <meshStandardMaterial color="#6e4830" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.82, -0.25]} castShadow>
          <boxGeometry args={[0.78, 0.3, 0.04]} />
          <meshStandardMaterial color="#8c5e3e" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.76, 0.25]} castShadow>
          <boxGeometry args={[0.78, 0.18, 0.04]} />
          <meshStandardMaterial color="#8c5e3e" roughness={0.78} />
        </mesh>
        {[-0.37, 0.37].map((sx) => (
          <mesh key={sx} position={[sx, 0.8, 0]} castShadow>
            <boxGeometry args={[0.04, 0.26, 0.54]} />
            <meshStandardMaterial color="#7d5236" roughness={0.78} />
          </mesh>
        ))}
        {['#2c4a6b', '#8c4f44', '#4d7362', '#b88c4a', '#5c4b75', '#d49a56', '#3c6278', '#7a4d5c'].map(
          (col, idx) => (
            <mesh key={idx} position={[0, 0.84, -0.17 + idx * 0.048]} rotation={[-0.18, 0, 0]} castShadow>
              <boxGeometry args={[0.66, 0.44, 0.018]} />
              <meshStandardMaterial color={col} roughness={0.65} />
            </mesh>
          )
        )}
        <mesh position={[0, 0.52, 0.285]}>
          <planeGeometry args={[0.42, 0.12]} />
          <meshStandardMaterial color="#d4b06a" metalness={0.65} roughness={0.35} />
        </mesh>
      </group>

      {/* Left of Record Wall: Framed 《我乐意》 Real Portrait + Potted Fiddle-Leaf Fig Plant */}
      <VaePhotoPoster
        imagePath="/posters/vae-woleyi.jpg"
        captionTitle="许嵩 · 我乐意"
        captionSub="SUNLIGHT PORTRAIT"
        position={[-3.52, 2.02, -0.14]}
        scale={0.82}
        label="《我乐意》许嵩暖阳实拍海报 · 点击播放《我乐意》"
        onClick={() => {
          const song = SONGS.find((s) => s.title === '我乐意');
          if (song) selectSong(song.id, true);
        }}
      />
      <group position={[-3.48, 0, 0.28]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.16, 0.44, 14]} />
          <meshStandardMaterial color="#b87654" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.028, 0.038, 0.55, 8]} />
          <meshStandardMaterial color="#4a6345" />
        </mesh>
        {[
          [0, 0.94, 0, 0.28],
          [-0.2, 0.78, 0.14, 0.22],
          [0.21, 0.82, -0.1, 0.23],
          [0.06, 0.72, 0.2, 0.19],
        ].map(([lx, ly, lz, r], i) => (
          <mesh key={i} position={[lx, ly, lz]} castShadow>
            <sphereGeometry args={[r, 10, 10]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#457551' : '#5b8f66'} roughness={0.85} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/**
 * FLOOR 1 EAST ZONE: Ultra-Detailed Audiophile Hi-Fi Console + Plush Sofa + Vae News Pinboard + Posters!
 */
const EastAudioAndNewsLounge: React.FC = () => {
  const currentSongId = useNookStore((s) => s.currentSongId);
  const isPlaying = useNookStore((s) => s.isPlaying);
  const togglePlay = useNookStore((s) => s.togglePlay);
  const setActiveTab = useNookStore((s) => s.setActiveTab);
  const setArchiveDrawerOpen = useNookStore((s) => s.setArchiveDrawerOpen);
  const setSelectedAlbumFilter = useNookStore((s) => s.setSelectedAlbumFilter);

  const discRef = useRef<THREE.Mesh>(null);
  const eqBarsRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const [boardHover, setBoardHover] = useState(false);

  const song = SONG_MAP[currentSongId] ?? SONGS[0];
  const discTexture = useMemo(() => getCoverTexture(resolveSongCover(song)), [song]);
  const boardTex = useMemo(() => createBulletinBoardTexture(), []);
  useEffect(() => () => boardTex.dispose(), [boardTex]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (discRef.current && isPlaying) {
      discRef.current.rotation.y -= delta * 2.1;
    }
    if (ringRef.current) {
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      if (isPlaying) {
        const pulse = (t * 0.8) % 1;
        ringRef.current.scale.setScalar(0.8 + pulse * 0.95);
        mat.opacity = (1 - pulse) * 0.42;
      } else {
        mat.opacity = 0;
      }
    }
    if (eqBarsRef.current) {
      const bars = soundEngine.getSpectrumBars(t, isPlaying);
      eqBarsRef.current.children.forEach((child, idx) => {
        const val = bars[idx] ?? 0.1;
        child.scale.y = THREE.MathUtils.lerp(child.scale.y, 0.15 + val * 1.4, 0.25);
      });
    }
  });

  return (
    <group position={[0, 0.32, 0]}>
      {/* ==================== ULTRA-DETAILED AUDIOPHILE CD & VINYL CONSOLE ==================== */}
      <group position={[3.35, 0, -0.55]} rotation={[0, -Math.PI / 2, 0]}>
        {/* Mid-Century Oak Audiophile Cabinet with Tapered Legs */}
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.68, 0.82]} />
          <meshStandardMaterial color="#704a31" roughness={0.75} />
        </mesh>
        {[
          [-0.92, 0.1, -0.32],
          [0.92, 0.1, -0.32],
          [-0.92, 0.1, 0.32],
          [0.92, 0.1, 0.32],
        ].map(([lx, ly, lz], i) => (
          <mesh key={i} position={[lx, ly, lz]} castShadow>
            <cylinderGeometry args={[0.032, 0.02, 0.22, 8]} />
            <meshStandardMaterial color="#4a3122" />
          </mesh>
        ))}
        {/* Open Lower Vinyl Cubby filled with Stacked Record Spines */}
        <mesh position={[0, 0.46, 0.415]}>
          <boxGeometry args={[1.92, 0.52, 0.02]} />
          <meshStandardMaterial color="#382519" roughness={0.9} />
        </mesh>
        {Array.from({ length: 14 }, (_, i) => (
          <mesh key={i} position={[-0.78 + i * 0.055, 0.46, 0.43]}>
            <boxGeometry args={[0.028, 0.44, 0.04]} />
            <meshStandardMaterial
              color={['#4a6b82', '#9e5c4a', '#597d65', '#c99b52', '#6e577d', '#d9d0be'][i % 6]}
              roughness={0.75}
            />
          </mesh>
        ))}
        {/* Right Drawer with Brass Pull Handle */}
        <mesh position={[0.52, 0.46, 0.425]}>
          <boxGeometry args={[0.82, 0.46, 0.03]} />
          <meshStandardMaterial color="#875a3b" roughness={0.75} />
        </mesh>
        <mesh position={[0.52, 0.5, 0.455]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.015, 0.015, 0.24, 8]} />
          <meshStandardMaterial color="#d9b468" metalness={0.82} roughness={0.22} />
        </mesh>

        {/* Center High-Craft CD / Vinyl Turntable Chassis */}
        <group
          position={[0, 0.92, 0.02]}
          onClick={(e) => {
            e.stopPropagation();
            togglePlay();
          }}
          onPointerOver={() => {
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          {/* Brushed Walnut & Dark Gunmetal Plinth */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.92, 0.16, 0.66]} />
            <meshStandardMaterial color="#232a38" roughness={0.32} metalness={0.4} />
          </mesh>
          {/* Brushed Aluminum Recessed Platter Ring */}
          <mesh position={[-0.08, 0.085, 0]}>
            <cylinderGeometry args={[0.265, 0.275, 0.018, 32]} />
            <meshStandardMaterial color="#d2dbe6" metalness={0.85} roughness={0.22} />
          </mesh>
          {/* Spinning Cover-Mapped Physical Disc */}
          <mesh ref={discRef} position={[-0.08, 0.1, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.24, 0.015, 32]} />
            <meshStandardMaterial map={discTexture} roughness={0.22} metalness={0.2} />
          </mesh>
          <mesh position={[-0.08, 0.116, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 0.02, 16]} />
            <meshStandardMaterial color="#e0e7f0" metalness={0.85} roughness={0.18} />
          </mesh>
          {/* Articulated Metallic Tonearm & Cartridge Head resting toward the spinning disc! */}
          <group position={[0.28, 0.12, -0.18]}>
            <mesh>
              <cylinderGeometry args={[0.055, 0.065, 0.06, 14]} />
              <meshStandardMaterial color="#cfd8e3" metalness={0.85} roughness={0.22} />
            </mesh>
            <mesh
              position={[-0.14, 0.02, 0.15]}
              rotation={[Math.PI / 2, 0, isPlaying ? 0.62 : 0.18]}
            >
              <cylinderGeometry args={[0.01, 0.01, 0.36, 8]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.15} />
            </mesh>
          </group>
          {/* Twin Glowing Warm Amber VU Meter Windows on Front Face! */}
          {[-0.24, -0.02].map((vx) => (
            <mesh key={vx} position={[vx, 0.01, 0.335]}>
              <planeGeometry args={[0.16, 0.08]} />
              <meshStandardMaterial
                color="#ffe9b5"
                emissive="#ffad42"
                emissiveIntensity={isPlaying ? 1.8 : 0.45}
                toneMapped={false}
              />
            </mesh>
          ))}
          {/* 3 Rotary Brass Control Knobs on Front Right */}
          {[0.18, 0.28, 0.38].map((kx) => (
            <mesh key={kx} position={[kx, 0.0, 0.34]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.026, 0.028, 0.035, 14]} />
              <meshStandardMaterial color="#d9b468" metalness={0.82} roughness={0.24} />
            </mesh>
          ))}
          {/* 4 Glowing Orange Vacuum Tubes on Rear Amplifier Strip */}
          {[-0.36, -0.28, -0.2, -0.12].map((tx) => (
            <mesh key={tx} position={[tx, 0.13, -0.25]}>
              <cylinderGeometry args={[0.02, 0.02, 0.1, 10]} />
              <meshStandardMaterial
                color="#ffd699"
                emissive="#ff9233"
                emissiveIntensity={isPlaying ? 2.5 : 0.65}
                toneMapped={false}
              />
            </mesh>
          ))}
          {/* Expanding Sound Wave Halo */}
          <mesh ref={ringRef} position={[-0.08, 0.14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.26, 0.3, 32]} />
            <meshBasicMaterial color="#fcd38a" transparent opacity={0} side={THREE.DoubleSide} />
          </mesh>
        </group>

        {/* Twin 2-Way Hi-Fi Bookshelf Speakers */}
        {[-0.78, 0.78].map((sx) => (
          <group key={sx} position={[sx, 1.08, -0.04]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.34, 0.48, 0.32]} />
              <meshStandardMaterial color="#4a3122" roughness={0.74} />
            </mesh>
            <mesh position={[0, -0.07, 0.165]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.105, 0.105, 0.02, 20]} />
              <meshStandardMaterial color="#1a1f29" roughness={0.45} />
            </mesh>
            <mesh position={[0, -0.07, 0.175]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.035, 0.035, 0.02, 16]} />
              <meshStandardMaterial color="#cfa763" metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.12, 0.165]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.052, 0.052, 0.02, 16]} />
              <meshStandardMaterial color="#d49b4b" metalness={0.5} roughness={0.35} />
            </mesh>
          </group>
        ))}

        {/* Retro Leather Headphones on Brass Stand */}
        <group position={[0.78, 0.85, 0.26]}>
          <mesh position={[0, 0.015, 0]}>
            <cylinderGeometry args={[0.06, 0.065, 0.025, 12]} />
            <meshStandardMaterial color="#593a27" />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 0.24, 8]} />
            <meshStandardMaterial color="#cfa763" metalness={0.75} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.24, 0]}>
            <torusGeometry args={[0.075, 0.014, 8, 16, Math.PI]} />
            <meshStandardMaterial color="#6e442c" roughness={0.7} />
          </mesh>
          {[-0.075, 0.075].map((ex) => (
            <mesh key={ex} position={[ex, 0.21, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.04, 0.04, 0.032, 12]} />
              <meshStandardMaterial color="#3b271c" roughness={0.6} />
            </mesh>
          ))}
        </group>

        {/* 8-Bar Audio Equalizer Strip */}
        <group ref={eqBarsRef} position={[-0.24, 0.94, -0.3]}>
          {Array.from({ length: 8 }, (_, i) => (
            <mesh key={i} position={[i * 0.07, 0.12, 0]}>
              <boxGeometry args={[0.04, 0.22, 0.03]} />
              <meshStandardMaterial
                color="#fcd38a"
                emissive="#f59e0b"
                emissiveIntensity={isPlaying ? 2.2 : 0.35}
                toneMapped={!isPlaying}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* ==================== PLUSH CARAMEL CARTOON READING SOFA + FLOOR LAMP ==================== */}
      <group position={[3.35, 0, 2.05]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.65, 0.36, 0.82]} />
          <meshStandardMaterial color="#c47d4e" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.68, -0.3]} castShadow>
          <boxGeometry args={[1.65, 0.56, 0.22]} />
          <meshStandardMaterial color="#b87144" roughness={0.9} />
        </mesh>
        {[-0.78, 0.78].map((ax) => (
          <mesh key={ax} position={[ax, 0.52, 0]} castShadow>
            <boxGeometry args={[0.16, 0.42, 0.84]} />
            <meshStandardMaterial color="#b06b3f" roughness={0.9} />
          </mesh>
        ))}
        {/* Three Plump Xu Song Real-Photo Throw Pillows cleanly seated ON TOP of seat (y=0.52) & IN FRONT of backrest (z=-0.19)! */}
        <XuSongPhotoPillow
          imagePath="/posters/vae-huxizhiye.jpg"
          fabricColor="#e8dfd1"
          accentColor="#6c8b7b"
          caption="许嵩 · 呼吸之野"
          position={[-0.45, 0.698, -0.092]}
          rotation={[-0.17, 0.16, 0.04]}
          size={0.34}
        />
        <XuSongPhotoPillow
          imagePath="/posters/vae-zidingyi.jpg"
          fabricColor="#f2e6d4"
          accentColor="#b8764f"
          caption="许嵩 · 自定义"
          position={[0.0, 0.676, -0.096]}
          rotation={[-0.15, 0.0, 0.0]}
          size={0.30}
        />
        <XuSongPhotoPillow
          imagePath="/posters/vae-woleyi.jpg"
          fabricColor="#ece2d4"
          accentColor="#7a5c8f"
          caption="许嵩 · 我乐意"
          position={[0.45, 0.698, -0.092]}
          rotation={[-0.17, -0.16, -0.04]}
          size={0.34}
        />
      </group>

      {/* ==================== CLICKABLE VAE NEWS CORK PINBOARD & POSTER ON EAST SOLID PIERS ==================== */}
      <group
        position={[4.64, 1.92, -2.85]}
        rotation={[0, -Math.PI / 2, 0]}
        onClick={(e) => {
          if (e.delta > 6 || useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          setActiveTab('news');
          setArchiveDrawerOpen(true);
          useNookStore.getState().showInteractionToast('📌 已打开许嵩音乐资讯与书店公告栏');
        }}
        onPointerOver={(e) => {
          if (useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          setBoardHover(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setBoardHover(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh castShadow>
          <boxGeometry args={[1.56, 1.06, 0.05]} />
          <meshStandardMaterial color="#6e4a30" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[1.44, 0.94]} />
          <meshStandardMaterial
            map={boardTex}
            emissiveMap={boardTex}
            emissive="#ffe2a8"
            emissiveIntensity={boardHover ? 0.35 : 0.08}
            roughness={0.85}
          />
        </mesh>
      </group>

      <VaePhotoPoster
        imagePath="/posters/vae-anbo.jpg"
        captionTitle="许嵩 · 安泊猜想"
        captionSub="2026 AMBER CONJECTURE"
        position={[4.62, 1.88, 3.25]}
        rotationY={-Math.PI / 2}
        scale={0.88}
        label="2026《安泊猜想》许嵩书房实拍海报 · 点击浏览专辑"
        onClick={() => {
          setSelectedAlbumFilter('anbocaixiang');
          setActiveTab('music');
          setArchiveDrawerOpen(true);
        }}
      />
    </group>
  );
};

/** Real Working Analog Wall Clock */
const LiteraryWallClock: React.FC<{ position: [number, number, number] }> = ({ position }) => {
  const hourRef = useRef<THREE.Mesh>(null);
  const minRef = useRef<THREE.Mesh>(null);
  const timeOfDay = useNookStore((s) => s.timeOfDay);

  useFrame(() => {
    const hours = timeOfDay % 12;
    const mins = (timeOfDay - Math.floor(timeOfDay)) * 60;
    if (hourRef.current) hourRef.current.rotation.z = -(hours / 12) * Math.PI * 2;
    if (minRef.current) minRef.current.rotation.z = -(mins / 60) * Math.PI * 2;
  });

  return (
    <group position={position} rotation={[0, Math.PI / 2, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.06, 24]} />
        <meshStandardMaterial color="#593a27" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0, 0.033]}>
        <circleGeometry args={[0.26, 24]} />
        <meshStandardMaterial color="#f5ecdc" roughness={0.85} />
      </mesh>
      <mesh ref={hourRef} position={[0, 0, 0.04]}>
        <boxGeometry args={[0.022, 0.14, 0.01]} />
        <meshStandardMaterial color="#2a221d" />
      </mesh>
      <mesh ref={minRef} position={[0, 0, 0.045]}>
        <boxGeometry args={[0.015, 0.19, 0.01]} />
        <meshStandardMaterial color="#7d4f32" />
      </mesh>
    </group>
  );
};

/**
 * FLOOR 1 WEST WALL (x = -3.7): ULTRA-DETAILED SPECIALTY COFFEE BAR!
 * Dual-group retro espresso machine (2 pressure gauges, chrome brew heads, portafilters,
 * cup warmer with 6 stacked mugs, espresso grinder with clear bean hopper!), V60 pour-over,
 * 3-dessert pastry glass display showcase, bean jars, syrup bottles, menu board, & clock.
 */
const CoffeeBarZone: React.FC = () => {
  const coffeeBrewingUntil = useNookStore((s) => s.coffeeBrewingUntil);
  const triggerCoffeeBrew = useNookStore((s) => s.triggerCoffeeBrew);
  const showInteractionToast = useNookStore((s) => s.showInteractionToast);
  const steamRef = useRef<THREE.Group>(null);

  const menuTex = useMemo(() => createCafeMenuTexture(), []);
  useEffect(() => () => menuTex.dispose(), [menuTex]);

  useFrame(({ clock }) => {
    if (!steamRef.current) return;
    const isBrewing = Date.now() < coffeeBrewingUntil;
    const t = clock.getElapsedTime();
    steamRef.current.children.forEach((child, idx) => {
      const speed = isBrewing ? 1.45 : 0.55;
      const cycle = (t * speed + idx * 0.25) % 1;
      child.position.set(
        Math.sin(t * 2 + idx) * 0.05,
        cycle * (isBrewing ? 0.78 : 0.36),
        Math.cos(t * 1.8 + idx) * 0.04
      );
      const s = (isBrewing ? 0.058 : 0.032) + cycle * (isBrewing ? 0.1 : 0.048);
      child.scale.setScalar(s);
      const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
      mat.opacity = Math.sin(cycle * Math.PI) * (isBrewing ? 0.65 : 0.25);
    });
  });

  return (
    <group position={[-3.75, 0.32, 1.68]}>
      {/* Long Fluted Wood Specialty Coffee Counter (3.3m long, clean clearance from stairs!) */}
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.96, 0.96, 3.3]} />
        <meshStandardMaterial color="#5e3e29" roughness={0.8} />
      </mesh>
      {Array.from({ length: 18 }, (_, i) => (
        <mesh key={i} position={[0.49, 0.48, -1.52 + i * 0.178]} castShadow>
          <cylinderGeometry args={[0.024, 0.024, 0.92, 8]} />
          <meshStandardMaterial color="#875a3b" roughness={0.78} />
        </mesh>
      ))}
      {/* Warm Cream Marble Countertop */}
      <mesh position={[0, 0.98, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.08, 0.08, 3.42]} />
        <meshStandardMaterial color="#f5ece0" roughness={0.42} />
      </mesh>

      {/* Back Wall Floating Cafe Shelf: Coffee Bean Canisters, Syrup Bottles, Mugs, Menu & Clock */}
      <group position={[-0.78, 1.78, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.26, 0.048, 3.2]} />
          <meshStandardMaterial color="#7d5236" roughness={0.78} />
        </mesh>
        {[-1.25, -0.95, -0.65, -0.35].map((jz, idx) => (
          <group key={idx} position={[0, 0.15, jz]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.072, 0.072, 0.24, 12]} />
              <meshStandardMaterial
                color={['#543725', '#6e4932', '#422c1f', '#805a3f'][idx]}
                roughness={0.35}
              />
            </mesh>
            <mesh position={[0, 0.13, 0]}>
              <cylinderGeometry args={[0.078, 0.078, 0.036, 12]} />
              <meshStandardMaterial color="#c49562" roughness={0.7} />
            </mesh>
          </group>
        ))}
        {/* Short Cozy Ceramic Mugs neatly below the Lyrics Screen (100% unobstructed display!) */}
        {[0.08, 0.34, 0.60, 0.86].map((mz, idx) => (
          <mesh key={idx} position={[0.02, 0.085, mz]} castShadow>
            <cylinderGeometry args={[0.055, 0.048, 0.12, 12]} />
            <meshStandardMaterial color={idx % 2 === 1 ? '#5f8273' : '#f7efe0'} roughness={0.4} />
          </mesh>
        ))}
        {/* Tall Syrup Glass Bottles tucked cleanly on the right end below the wall clock */}
        {[1.18, 1.35, 1.52].map((bz, i) => (
          <group key={i} position={[0, 0.16, bz]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.038, 0.046, 0.26, 12]} />
              <meshStandardMaterial color={['#b56b35', '#8c3c48', '#d4a34c'][i]} roughness={0.22} />
            </mesh>
            <mesh position={[0, 0.16, 0]}>
              <cylinderGeometry args={[0.014, 0.016, 0.07, 8]} />
              <meshStandardMaterial color="#e0e7f0" metalness={0.7} />
            </mesh>
          </group>
        ))}
        {/* Hand-Lettered Cafe Menu Chalkboard shifted neatly north to pair with the illuminated Lyrics Screen */}
        <mesh position={[-0.1, 0.72, -1.04]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[1.14, 0.74, 0.04]} />
          <meshStandardMaterial color="#593a27" roughness={0.8} />
        </mesh>
        <mesh position={[-0.075, 0.72, -1.04]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.06, 0.66]} />
          <meshStandardMaterial map={menuTex} roughness={0.9} />
        </mesh>
      </group>

      {/* Boutique Illuminated 3D OLED Lyrics Electronic Display Screen centered unobstructed on the Coffee Bar Wall! */}
      <WallLyricsScreen position={[-0.89, 2.52, 0.44]} rotationY={Math.PI / 2} />

      <LiteraryWallClock position={[-0.88, 2.52, 1.76]} />

      {/* ==================== PRO DUAL-GROUP RETRO ESPRESSO MACHINE & GRINDER ==================== */}
      <group
        position={[-0.06, 1.02, -0.58]}
        onClick={(e) => {
          if (e.delta > 6 || useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          triggerCoffeeBrew();
          showInteractionToast('☕ 正在为你萃取深夜特调拿铁…');
        }}
        onPointerOver={(e) => {
          if (useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Main Sage-Green & Brushed Steel Chassis */}
        <mesh position={[0, 0.28, 0]} castShadow>
          <boxGeometry args={[0.48, 0.54, 0.82]} />
          <meshStandardMaterial color="#67ab98" roughness={0.32} metalness={0.28} />
        </mesh>
        {/* Chrome Front Upper Fascia + Dual Groupheads */}
        <mesh position={[0.24, 0.39, 0]}>
          <boxGeometry args={[0.14, 0.16, 0.74]} />
          <meshStandardMaterial color="#dce4ee" metalness={0.82} roughness={0.18} />
        </mesh>
        {/* 2 Brass Pressure Gauges on Front Fascia */}
        {[-0.26, 0.26].map((gz) => (
          <group key={gz} position={[0.315, 0.4, gz]} rotation={[0, Math.PI / 2, 0]}>
            <mesh>
              <circleGeometry args={[0.042, 14]} />
              <meshStandardMaterial color="#fff8eb" roughness={0.3} />
            </mesh>
            <mesh position={[0, 0, -0.002]}>
              <ringGeometry args={[0.04, 0.05, 14]} />
              <meshStandardMaterial color="#d4ad64" metalness={0.8} roughness={0.25} />
            </mesh>
          </group>
        ))}
        {/* Dual Groupheads + Wooden Portafilter Handles */}
        {[-0.14, 0.14].map((pz) => (
          <group key={pz} position={[0.26, 0.28, pz]}>
            <mesh>
              <cylinderGeometry args={[0.055, 0.05, 0.07, 14]} />
              <meshStandardMaterial color="#cfd8e3" metalness={0.85} roughness={0.2} />
            </mesh>
            <mesh position={[0.11, -0.01, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.016, 0.02, 0.16, 8]} />
              <meshStandardMaterial color="#6e4328" roughness={0.75} />
            </mesh>
          </group>
        ))}
        {/* Stainless Steel Drip Tray Grille */}
        <mesh position={[0.24, 0.04, 0]}>
          <boxGeometry args={[0.22, 0.07, 0.78]} />
          <meshStandardMaterial color="#2a3140" metalness={0.65} roughness={0.32} />
        </mesh>
        {/* Top Brass Cup-Warmer Rail & 6 Stacked Ceramic Cups! */}
        <mesh position={[0, 0.59, 0]}>
          <boxGeometry args={[0.42, 0.06, 0.74]} />
          <meshStandardMaterial color="#cfa763" metalness={0.75} roughness={0.3} wireframe />
        </mesh>
        {[-0.24, -0.08, 0.08, 0.24].map((cz, i) => (
          <mesh key={i} position={[0, 0.6, cz]} castShadow>
            <cylinderGeometry args={[0.048, 0.042, 0.095, 12]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#fff6e6' : '#f2dfc2'} roughness={0.4} />
          </mesh>
        ))}
        {/* Two Latte Cups Brewing Underneath */}
        <mesh position={[0.26, 0.13, -0.14]} castShadow>
          <cylinderGeometry args={[0.055, 0.045, 0.11, 12]} />
          <meshStandardMaterial color="#fff8eb" roughness={0.4} />
        </mesh>
        <mesh position={[0.26, 0.13, 0.14]} castShadow>
          <cylinderGeometry args={[0.055, 0.045, 0.11, 12]} />
          <meshStandardMaterial color="#5f8273" roughness={0.4} />
        </mesh>
        {/* Rising Steam Particles */}
        <group ref={steamRef} position={[0.26, 0.23, 0.14]}>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i}>
              <sphereGeometry args={[1, 8, 8]} />
              <meshStandardMaterial color="#ffffff" transparent opacity={0.32} depthWrite={false} />
            </mesh>
          ))}
        </group>

        {/* Companion Coffee Bean Grinder with Clear Bean Hopper right beside Machine */}
        <group position={[0.02, 0, -0.62]}>
          <mesh position={[0, 0.18, 0]} castShadow>
            <boxGeometry args={[0.22, 0.34, 0.22]} />
            <meshStandardMaterial color="#2c3340" roughness={0.4} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.44, 0]}>
            <cylinderGeometry args={[0.12, 0.05, 0.2, 14]} />
            <meshPhysicalMaterial color="#eef6ff" transparent opacity={0.38} roughness={0.1} />
          </mesh>
          <mesh position={[0, 0.41, 0]}>
            <cylinderGeometry args={[0.1, 0.045, 0.13, 12]} />
            <meshStandardMaterial color="#4a2e1d" roughness={0.9} />
          </mesh>
        </group>
      </group>

      {/* Copper Pour-Over Kettle + V60 Glass Dripper Server */}
      <group position={[0.1, 1.02, 0.32]}>
        <mesh position={[0, 0.1, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.1, 0.2, 14]} />
          <meshStandardMaterial color="#c98055" metalness={0.72} roughness={0.26} />
        </mesh>
        <mesh position={[0.1, 0.12, 0]} rotation={[0, 0, -0.55]}>
          <cylinderGeometry args={[0.012, 0.018, 0.16, 8]} />
          <meshStandardMaterial color="#c98055" metalness={0.72} roughness={0.26} />
        </mesh>
        <mesh position={[0, 0.08, 0.28]}>
          <cylinderGeometry args={[0.055, 0.085, 0.16, 14]} />
          <meshPhysicalMaterial color="#ffffff" transparent opacity={0.32} roughness={0.08} />
        </mesh>
        <mesh position={[0, 0.05, 0.28]}>
          <cylinderGeometry args={[0.068, 0.078, 0.08, 12]} />
          <meshStandardMaterial color="#422616" roughness={0.2} />
        </mesh>
      </group>

      {/* Boutique Glass Dessert & Pastry Showcase (Strawberry Shortcake, Matcha Roll & Croissant!) */}
      <group position={[0.08, 1.02, 1.15]}>
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[0.48, 0.06, 0.92]} />
          <meshStandardMaterial color="#8c5f3e" roughness={0.75} />
        </mesh>
        {/* Strawberry Shortcake */}
        <mesh position={[0, 0.13, -0.26]} castShadow>
          <cylinderGeometry args={[0.12, 0.12, 0.14, 14]} />
          <meshStandardMaterial color="#fff6e6" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.22, -0.26]}>
          <sphereGeometry args={[0.042, 8, 8]} />
          <meshStandardMaterial color="#e04f5f" roughness={0.45} />
        </mesh>
        {/* Matcha Cream Roll */}
        <mesh position={[0, 0.12, 0.02]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.085, 0.085, 0.16, 14]} />
          <meshStandardMaterial color="#7aa874" roughness={0.85} />
        </mesh>
        {/* Golden Croissant */}
        <mesh position={[0, 0.11, 0.28]} rotation={[0, 0.4, 0]} castShadow>
          <capsuleGeometry args={[0.055, 0.12, 6, 10]} />
          <meshStandardMaterial color="#d99648" roughness={0.82} />
        </mesh>
        {/* Clear Glass Showcase Box */}
        <mesh position={[0, 0.22, 0]}>
          <boxGeometry args={[0.46, 0.34, 0.9]} />
          <meshPhysicalMaterial color="#eef6ff" transparent opacity={0.22} roughness={0.06} clearcoat={1} />
        </mesh>
      </group>

      {/* Three Warm Brass & Opal-Glass Globe Pendant Lamps framed cleanly FLANKING the Lyrics Screen (zero screen obstruction!) */}
      {[-1.52, -0.42, 1.38].map((pz) => (
        <group key={pz} position={[0.14, 2.74, pz]}>
          <mesh position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 0.36, 6]} />
            <meshStandardMaterial color="#2a2f3a" />
          </mesh>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.04, 0.058, 0.06, 12]} />
            <meshStandardMaterial color="#cfa763" metalness={0.75} roughness={0.28} />
          </mesh>
          <mesh position={[0, -0.07, 0]}>
            <sphereGeometry args={[0.11, 14, 14]} />
            <meshStandardMaterial
              color="#fff6db"
              emissive="#ffbf66"
              emissiveIntensity={1.9}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/**
 * FLOOR 1 CENTER & SOUTH:
 * - Central Island New-Arrivals Book Display Table
 * - Detailed Window Reading Tables (latte-art mugs on saucers, sliced cakes, green banker's lamps, open books!)
 * - 🐾 格洛米 (Gromit the Q-Version Corgi!) lounging happily on its plush bed!
 */
const CenterTablesAndGromit: React.FC = () => {
  const tableLampsOn = useNookStore((s) => s.tableLampsOn);
  const toggleTableLamps = useNookStore((s) => s.toggleTableLamps);

  const tables: [number, number][] = [
    [-1.45, 2.55],
    [0.85, 2.55],
  ];

  return (
    <group position={[0, 0.32, 0]}>
      {/* ==================== CENTRAL ISLAND CURATED BOOK DISPLAY TABLE (clear of North CD Wall view!) ==================== */}
      <group position={[-1.15, 0, -0.35]}>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.95, 0.08, 1.02]} />
          <meshStandardMaterial color="#a6734a" roughness={0.74} />
        </mesh>
        {/* Lower Shelf filled with Extra Art Books */}
        <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.76, 0.05, 0.86]} />
          <meshStandardMaterial color="#875a3b" roughness={0.78} />
        </mesh>
        {[
          [-0.86, 0.36, -0.42],
          [0.86, 0.36, -0.42],
          [-0.86, 0.36, 0.42],
          [0.86, 0.36, 0.42],
        ].map(([lx, ly, lz], i) => (
          <mesh key={i} position={[lx, ly, lz]} castShadow>
            <cylinderGeometry args={[0.036, 0.028, 0.72, 8]} />
            <meshStandardMaterial color="#593a27" />
          </mesh>
        ))}
        {/* Neat Stacked Curated Books + Ceramic Pitcher Flower Vase (front-center & front-right reserved for 《海上灵光》 & 《摄影艺术》 camera!) */}
        {[
          [-0.62, 0.79, -0.15, '#476678', 0.1],
          [-0.62, 0.835, -0.15, '#9c5c4b', -0.05],
          [-0.56, 0.79, 0.22, '#597362', 0.16],
        ].map(([bx, by, bz, col, rot], i) => (
          <mesh key={i} position={[bx as number, by as number, bz as number]} rotation={[0, rot as number, 0]} castShadow>
            <boxGeometry args={[0.34, 0.042, 0.24]} />
            <meshStandardMaterial color={col as string} roughness={0.8} />
          </mesh>
        ))}
        {/* Ceramic Pitcher with Small Floral Sprig */}
        <group position={[0.45, 0.76, -0.22]}>
          <mesh position={[0, 0.12, 0]} castShadow>
            <cylinderGeometry args={[0.065, 0.095, 0.24, 14]} />
            <meshStandardMaterial color="#f5ecdc" roughness={0.42} />
          </mesh>
          <mesh position={[0, 0.28, 0]}>
            <sphereGeometry args={[0.09, 10, 10]} />
            <meshStandardMaterial color="#e8b878" roughness={0.8} />
          </mesh>
          <mesh position={[0.07, 0.26, 0.05]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshStandardMaterial color="#f5c0ce" roughness={0.8} />
          </mesh>
        </group>
      </group>

      {/* ==================== ULTRA-DETAILED CAFÉ READING TABLES BY REFLECTIVE WINDOW ==================== */}
      {tables.map(([tx, tz], idx) => (
        <group key={idx} position={[tx, 0, tz]}>
          {/* Beveled Round Oak Tabletop + Cream Linen Table Runner */}
          <mesh position={[0, 0.69, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.56, 0.54, 0.065, 24]} />
            <meshStandardMaterial color="#a67249" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.725, 0]}>
            <boxGeometry args={[0.26, 0.008, 1.04]} />
            <meshStandardMaterial color="#f2e7d5" roughness={0.94} />
          </mesh>
          <mesh position={[0, 0.34, 0]} castShadow>
            <cylinderGeometry args={[0.065, 0.085, 0.68, 12]} />
            <meshStandardMaterial color="#4a3122" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.28, 0.3, 0.06, 16]} />
            <meshStandardMaterial color="#4a3122" roughness={0.8} />
          </mesh>

          {/* Cushioned Café Chairs */}
          {[-0.72, 0.72].map((cx) => (
            <group key={cx} position={[cx, 0, 0]}>
              <mesh position={[0, 0.42, 0]} castShadow>
                <cylinderGeometry args={[0.22, 0.2, 0.06, 14]} />
                <meshStandardMaterial color="#875838" roughness={0.82} />
              </mesh>
              <mesh position={[0, 0.465, 0]}>
                <cylinderGeometry args={[0.19, 0.19, 0.045, 14]} />
                <meshStandardMaterial color="#d9c6a8" roughness={0.92} />
              </mesh>
              <mesh position={[cx > 0 ? 0.18 : -0.18, 0.7, 0]} castShadow>
                <boxGeometry args={[0.055, 0.48, 0.36]} />
                <meshStandardMaterial color="#7d4f32" roughness={0.82} />
              </mesh>
              <mesh position={[0, 0.2, 0]} castShadow>
                <cylinderGeometry args={[0.038, 0.055, 0.4, 8]} />
                <meshStandardMaterial color="#593a27" roughness={0.8} />
              </mesh>
            </group>
          ))}

          {/* Clickable Classic Green Banker's Lamp */}
          <group
            position={[0, 0.73, -0.14]}
            onClick={(e) => {
              e.stopPropagation();
              toggleTableLamps();
            }}
            onPointerOver={() => {
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
          >
            <mesh position={[0, 0.02, 0]}>
              <cylinderGeometry args={[0.08, 0.09, 0.04, 12]} />
              <meshStandardMaterial color="#d4a24c" metalness={0.75} roughness={0.28} />
            </mesh>
            <mesh position={[0, 0.15, 0]}>
              <cylinderGeometry args={[0.016, 0.016, 0.26, 8]} />
              <meshStandardMaterial color="#d4a24c" metalness={0.75} roughness={0.28} />
            </mesh>
            <mesh position={[0, 0.28, 0]}>
              <boxGeometry args={[0.23, 0.09, 0.13]} />
              <meshStandardMaterial
                color="#2e8b57"
                emissive={tableLampsOn ? '#5ad48c' : '#000000'}
                emissiveIntensity={tableLampsOn ? 0.85 : 0}
                roughness={0.28}
              />
            </mesh>
            {tableLampsOn && (
              <pointLight
                position={[0, 0.22, 0.05]}
                color="#ffcf7d"
                intensity={2.4}
                distance={4.0}
                decay={2}
              />
            )}
          </group>

          {/* Detailed Latte-Art Ceramic Cup on Saucer + Cake Plate + Open Book */}
          <group position={[0.22, 0.73, 0.16]}>
            <mesh>
              <cylinderGeometry args={[0.085, 0.065, 0.015, 14]} />
              <meshStandardMaterial color="#fff6e6" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.048, 0]} castShadow>
              <cylinderGeometry args={[0.052, 0.042, 0.085, 12]} />
              <meshStandardMaterial color="#fff8eb" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.085, 0]}>
              <cylinderGeometry args={[0.044, 0.044, 0.008, 12]} />
              <meshStandardMaterial color="#9c6844" roughness={0.5} />
            </mesh>
          </group>
          {/* Mini Sliced Strawberry Cake on Plate */}
          <group position={[-0.24, 0.73, -0.02]}>
            <mesh>
              <cylinderGeometry args={[0.095, 0.08, 0.012, 14]} />
              <meshStandardMaterial color="#f5ede0" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.045, 0]} castShadow>
              <boxGeometry args={[0.1, 0.075, 0.085]} />
              <meshStandardMaterial color="#fff4df" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.09, 0]}>
              <sphereGeometry args={[0.025, 8, 8]} />
              <meshStandardMaterial color="#e04f5f" roughness={0.45} />
            </mesh>
          </group>
          {/* Open Book with Cream Pages on West table only (East table features vintage 《青年晚报》 newspaper!) */}
          {idx === 0 && (
            <mesh position={[-0.18, 0.74, 0.22]} rotation={[0, 0.34, 0]}>
              <boxGeometry args={[0.24, 0.024, 0.17]} />
              <meshStandardMaterial color="#f5ebd8" roughness={0.9} />
            </mesh>
          )}
        </group>
      ))}

      {/* ==================== 🐾 格洛米（自由溜达 Q 版柯基 + 固定宠物窝与陶瓷狗盆）==================== */}
      <GromitCorgi />
    </group>
  );
};

// Companion literary book titles for the densely packed 2nd-floor shelves
const COMPANION_BOOKS: { title: string; color: string }[] = [
  { title: '飞鸟集', color: '#476678' },
  { title: '人间词话', color: '#7d4d42' },
  { title: '瓦尔登湖', color: '#466b56' },
  { title: '小王子', color: '#39557a' },
  { title: '诗经选读', color: '#8a6b3f' },
  { title: '苏东坡传', color: '#6b4c3d' },
  { title: '夜航船', color: '#3d4c66' },
  { title: '浮生六记', color: '#825550' },
  { title: '宋词三百首', color: '#536e5c' },
  { title: '雅舍小品', color: '#9c7848' },
  { title: '百年孤独', color: '#61486b' },
  { title: '悉达多', color: '#4a616e' },
  { title: '月亮与六便士', color: '#734857' },
  { title: '看不见的城市', color: '#3c5c63' },
  { title: '世说新语', color: '#7a5c3d' },
  { title: '陶庵梦忆', color: '#5b4c42' },
  { title: '闲情偶寄', color: '#597362' },
  { title: '追忆似水年华', color: '#584b6e' },
  { title: '海子的诗', color: '#426075' },
  { title: '白夜行', color: '#333b4a' },
  { title: '挪威的森林', color: '#3b6149' },
  { title: '时间简史', color: '#263f6b' },
  { title: '唐诗鉴赏', color: '#854e3c' },
  { title: '红楼梦', color: '#7d3942' },
];

const NamedBookMesh: React.FC<{
  title: string;
  color: string;
  width: number;
  height: number;
  depth: number;
  position: [number, number, number];
  isFeatured?: boolean;
  onClick?: () => void;
  hoverText?: string;
}> = ({ title, color, width, height, depth, position, isFeatured = false, onClick, hoverText }) => {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef<THREE.Group>(null);
  const spineTex = useMemo(() => getBookSpineTexture(title, color, isFeatured), [title, color, isFeatured]);

  useFrame(() => {
    if (!groupRef.current) return;
    const targetZ = position[2] + (hovered ? 0.1 : 0);
    groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, targetZ, 0.18);
  });

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={(e) => {
        if (!onClick || e.delta > 6 || useNookStore.getState().viewSpace === 'outdoor') return;
        e.stopPropagation();
        onClick();
        if (hoverText) {
          useNookStore.getState().showInteractionToast(hoverText.replace(/\s*·\s*点击.*$/, ''));
        }
      }}
      onPointerOver={(e) => {
        if (!onClick || useNookStore.getState().viewSpace === 'outdoor') return;
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        if (!onClick) return;
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial
          color={color}
          emissive={hovered ? '#f5b855' : '#000000'}
          emissiveIntensity={hovered ? 0.35 : 0}
          roughness={0.82}
        />
      </mesh>
      <mesh position={[0, height / 2 + 0.002, -0.005]}>
        <boxGeometry args={[width - 0.012, 0.006, depth - 0.018]} />
        <meshStandardMaterial color="#f2e6cf" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0, depth / 2 + 0.002]}>
        <planeGeometry args={[width * 0.96, height * 0.96]} />
        <meshStandardMaterial
          map={spineTex}
          emissiveMap={isFeatured ? spineTex : undefined}
          emissive={isFeatured ? '#ffdc96' : '#000000'}
          emissiveIntensity={hovered ? 0.65 : isFeatured ? 0.18 : 0}
          roughness={0.72}
        />
      </mesh>
      {isFeatured && (
        <mesh position={[0, height / 2 + 0.026, depth / 2 - 0.01]}>
          <boxGeometry args={[0.016, 0.056, 0.008]} />
          <meshStandardMaterial color="#e0644f" emissive="#e0644f" emissiveIntensity={0.32} />
        </mesh>
      )}
    </group>
  );
};

/**
 * FLOOR 2 MEZZANINE LOFT (y = 3.37):
 * - North Wall: Expanded 6.8m 4-Bay Wall-to-Wall Dense Library Bookshelf (135+ named 3D books!)
 * - East Nook: 《时间简史》 Starry Astronomy Desk + Framed 《海上灵光》 Poster
 * - West Nook: 《不如吃茶去》 Low Tea Table & Floor Cushions + Framed 《呼吸之野》 Concert Poster
 */
const LoftLiteraryZone: React.FC = () => {
  const openArticle = useNookStore((s) => s.openArticle);
  const selectSong = useNookStore((s) => s.selectSong);
  const showInteractionToast = useNookStore((s) => s.showInteractionToast);
  const [hoveredEgg, setHoveredEgg] = useState(false);

  const shelvesData = useMemo(() => {
    const shelfY = [0.08, 0.56, 1.04, 1.52];
    // 4 clean bays strictly inside vertical dividers at [-3.36, -1.68, 0, 1.68, 3.36]
    const bays: [number, number][] = [
      [-3.3, -1.74],
      [-1.62, -0.06],
      [0.06, 1.62],
      [1.74, 3.3],
    ];

    const allShelves: {
      key: string;
      title: string;
      color: string;
      w: number;
      h: number;
      d: number;
      x: number;
      y: number;
      articleId?: string;
      hoverText?: string;
    }[] = [];

    let companionIdx = 0;

    shelfY.forEach((sy, shelfIdx) => {
      const featuredForBay = (bayIdx: number) => {
        if (shelfIdx === 1) return [ARTICLES[bayIdx]].filter(Boolean);
        if (shelfIdx === 2) return [ARTICLES[4 + bayIdx]].filter(Boolean);
        return [];
      };

      bays.forEach(([bayMin, bayMax], bayIdx) => {
        const limitMax = shelfIdx === 3 && bayIdx === 3 ? 2.45 : bayMax;
        let cursorX = bayMin + 0.015;
        let slot = 0;
        const featuredList = featuredForBay(bayIdx);
        let featuredCursor = 0;

        while (cursorX < limitMax - 0.08) {
          const shouldPlaceFeatured = featuredCursor < featuredList.length && slot >= 6;
          if (shouldPlaceFeatured) {
            const art = featuredList[featuredCursor++];
            const w = 0.118;
            const h = 0.38;
            const d = 0.25;
            if (cursorX + w > limitMax - 0.01) break;
            allShelves.push({
              key: `art-${art.id}`,
              title: art.spineLabel,
              color: art.bookColor,
              w,
              h,
              d,
              x: cursorX + w / 2,
              y: sy + h / 2,
              articleId: art.id,
              hoverText: `📖 ${art.title}（${art.publishDate}）· 点击阅读`,
            });
            cursorX += w + 0.008;
          } else {
            const comp = COMPANION_BOOKS[companionIdx % COMPANION_BOOKS.length];
            companionIdx++;
            const w = 0.072 + ((slot * 17 + shelfIdx * 7 + bayIdx * 3) % 4) * 0.01;
            const h = 0.27 + ((slot * 13 + shelfIdx * 11 + bayIdx * 5) % 6) * 0.022;
            const d = 0.21 + ((slot * 5) % 3) * 0.014;
            if (cursorX + w > limitMax - 0.01) break;
            allShelves.push({
              key: `book-${shelfIdx}-${bayIdx}-${slot}`,
              title: comp.title,
              color: comp.color,
              w,
              h,
              d,
              x: cursorX + w / 2,
              y: sy + h / 2,
            });
            cursorX += w + 0.004;
          }
          slot++;
        }
      });
    });

    return allShelves;
  }, []);

  return (
    <group position={[0, 3.37, -3.76]}>
      {/* Grand 6.8m 4-Bay Wall-to-Wall Walnut Library Bookcase */}
      <mesh position={[0, 1.04, -0.09]} castShadow receiveShadow>
        <boxGeometry args={[6.86, 2.1, 0.34]} />
        <meshStandardMaterial color="#593a27" roughness={0.82} />
      </mesh>
      {[-3.36, -1.68, 0, 1.68, 3.36].map((dx) => (
        <mesh key={dx} position={[dx, 1.04, 0.05]} castShadow>
          <boxGeometry args={[0.06, 2.04, 0.3]} />
          <meshStandardMaterial color="#6e4830" roughness={0.8} />
        </mesh>
      ))}
      {[0.05, 0.53, 1.01, 1.49, 2.06].map((sy) => (
        <mesh key={sy} position={[0, sy, 0.05]} castShadow receiveShadow>
          <boxGeometry args={[6.82, 0.056, 0.32]} />
          <meshStandardMaterial color="#7d5236" roughness={0.78} />
        </mesh>
      ))}
      <pointLight position={[0, 1.85, 1.25]} color="#ffdfa3" intensity={4.0} distance={7} decay={2} />

      {/* 135+ Densely Packed Named Books across 4 Full Bays! */}
      {shelvesData.map((b) => (
        <NamedBookMesh
          key={b.key}
          title={b.title}
          color={b.color}
          width={b.w}
          height={b.h}
          depth={b.d}
          position={[b.x, b.y, 0.04]}
          isFeatured={Boolean(b.articleId)}
          hoverText={b.hoverText}
          onClick={b.articleId ? () => openArticle(b.articleId!) : undefined}
        />
      ))}

      {/* Top-Right Shelf Decor: Horizontal Book Stack & Ceramic Bud Vase */}
      <group position={[2.82, 1.52, 0.04]}>
        <mesh position={[0, 0.03, 0]} castShadow>
          <boxGeometry args={[0.38, 0.055, 0.24]} />
          <meshStandardMaterial color="#597362" roughness={0.8} />
        </mesh>
        <mesh position={[0.02, 0.082, 0]} rotation={[0, 0.08, 0]} castShadow>
          <boxGeometry args={[0.34, 0.048, 0.22]} />
          <meshStandardMaterial color="#8f5c47" roughness={0.8} />
        </mesh>
        <mesh position={[0.32, 0.09, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.065, 0.18, 12]} />
          <meshStandardMaterial color="#f2e7d5" roughness={0.45} />
        </mesh>
        <mesh position={[0.32, 0.22, 0]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshStandardMaterial color="#e8b878" roughness={0.8} />
        </mesh>
      </group>

      {/* ==================== FLOOR 2 EAST CORNER: 《时间简史》 DESK + REAL XU SONG PHOTO GALLERY ==================== */}
      <VaePhotoPoster
        imagePath="/posters/vae-qingnianwanbao.jpg"
        captionTitle="许嵩 · 青年晚报"
        captionSub="PARIS · YOUTH EVENING POST"
        position={[4.6, 1.38, 1.95]}
        rotationY={-Math.PI / 2}
        scale={0.94}
        label="《青年晚报》巴黎实拍写真海报 · 点击播放《最佳歌手》"
        onClick={() => {
          const best = SONGS.find((s) => s.title === '最佳歌手');
          if (best) selectSong(best.id, true);
        }}
      />
      <VaePhotoPoster
        imagePath="/posters/vae-xunbaoyouxi.jpg"
        captionTitle="许嵩 · 寻宝游戏"
        captionSub="TREASURE HUNTING PHOTOGRAPH"
        position={[4.6, 1.38, 0.78]}
        rotationY={-Math.PI / 2}
        scale={0.94}
        label="《寻宝游戏》许嵩公路摄影海报 · 点击播放《如约而至》"
        onClick={() => {
          const song = SONGS.find((s) => s.title === '如约而至');
          if (song) selectSong(song.id, true);
        }}
      />

      <group position={[3.25, 0, 1.85]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.38, 0.065, 0.72]} />
          <meshStandardMaterial color="#9e6d47" roughness={0.76} />
        </mesh>
        {[-0.58, 0.58].map((lx) => (
          <mesh key={lx} position={[lx, 0.21, 0]} castShadow>
            <boxGeometry args={[0.07, 0.42, 0.62]} />
            <meshStandardMaterial color="#593a27" roughness={0.8} />
          </mesh>
        ))}
        {/* Starry Blue Book 《时间简史》 + Floating Miniature Saturn */}
        <group
          position={[0, 0.47, 0]}
          onClick={(e) => {
            if (e.delta > 6 || useNookStore.getState().viewSpace === 'outdoor') return;
            e.stopPropagation();
            soundEngine.playCdClickSfx();
            showInteractionToast('✨ 彩蛋《时间简史》：“霍金为你写出时间简史，我愿为你写出一首小诗”');
          }}
          onPointerOver={(e) => {
            if (useNookStore.getState().viewSpace === 'outdoor') return;
            e.stopPropagation();
            setHoveredEgg(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setHoveredEgg(false);
            document.body.style.cursor = 'auto';
          }}
        >
          <mesh castShadow>
            <boxGeometry args={[0.38, 0.044, 0.26]} />
            <meshStandardMaterial
              color="#1c3566"
              emissive="#3b82f6"
              emissiveIntensity={hoveredEgg ? 0.7 : 0.22}
              roughness={0.5}
            />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <sphereGeometry args={[0.058, 12, 12]} />
            <meshStandardMaterial
              color="#ffe599"
              emissive="#fbbf24"
              emissiveIntensity={1.6}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, 0.2, 0]} rotation={[1.15, 0.3, 0]}>
            <torusGeometry args={[0.105, 0.011, 8, 20]} />
            <meshStandardMaterial color="#fcd38a" emissive="#fcd38a" emissiveIntensity={1.2} />
          </mesh>
        </group>
      </group>

      {/* ==================== FLOOR 2 WEST CORNER: 《不如吃茶去》 TEA NOOK + REAL XU SONG PHOTO GALLERY ==================== */}
      <VaePhotoPoster
        imagePath="/posters/vae-huxizhiye.jpg"
        captionTitle="许嵩 · 呼吸之野"
        captionSub="WILDERNESS OF BREATH"
        position={[-4.6, 1.38, 1.95]}
        rotationY={Math.PI / 2}
        scale={0.94}
        label="《呼吸之野》许嵩湖畔实拍海报 · 点击播放《乌鸦》"
        onClick={() => {
          const wuya = SONGS.find((s) => s.title === '乌鸦');
          if (wuya) selectSong(wuya.id, true);
        }}
      />
      <VaePhotoPoster
        imagePath="/posters/vae-zidingyi.jpg"
        captionTitle="许嵩 · 自定义"
        captionSub="2009 DEBUT PORTRAIT"
        position={[-4.6, 1.38, 0.78]}
        rotationY={Math.PI / 2}
        scale={0.94}
        label="《自定义》许嵩首专实拍人像海报 · 点击播放《有何不可》"
        onClick={() => {
          const song = SONGS.find((s) => s.title === '有何不可');
          if (song) selectSong(song.id, true);
        }}
      />

      <group
        position={[-2.52, 0, 1.85]}
        onClick={(e) => {
          if (e.delta > 6 || useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          const tea = SONGS.find((s) => s.title === '山水之间');
          if (tea) selectSong(tea.id, true);
          showInteractionToast('🍵 《不如吃茶去》紫砂茶席 · 正在点播《山水之间》');
        }}
        onPointerOver={(e) => {
          if (useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Woven Round Tatami Mat */}
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <cylinderGeometry args={[1.05, 1.08, 0.04, 24]} />
          <meshStandardMaterial color="#c9b48a" roughness={0.95} />
        </mesh>
        {/* Low Zen Tea Table */}
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.96, 0.055, 0.68]} />
          <meshStandardMaterial color="#7d5236" roughness={0.78} />
        </mesh>
        {[
          [-0.4, 0.14, -0.26],
          [0.4, 0.14, -0.26],
          [-0.4, 0.14, 0.26],
          [0.4, 0.14, 0.26],
        ].map(([lx, ly, lz], i) => (
          <mesh key={i} position={[lx, ly, lz]}>
            <boxGeometry args={[0.05, 0.26, 0.05]} />
            <meshStandardMaterial color="#593a27" />
          </mesh>
        ))}
        {/* Exquisite Handcrafted Chinese Ru-Ware Celadon Gongfu Tea Set on 《庐州月》 Table! */}
        <GongfuTeaSet position={[-0.04, 0.308, -0.10]} />
        {/* Two Cozy Linen Floor Cushions */}
        {[-0.65, 0.65].map((cx, i) => (
          <mesh key={i} position={[cx, 0.075, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.3, 0.09, 16]} />
            <meshStandardMaterial color={i === 0 ? '#698574' : '#b87654'} roughness={0.94} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/** Curated Real Xu Song Portrait on the West Gallery Wall between Coffee Bar & Stairs */
const WestStaircasePhotoGallery: React.FC = () => {
  const selectSong = useNookStore((s) => s.selectSong);
  return (
    <group>
      <VaePhotoPoster
        imagePath="/posters/vae-qiangu.jpg"
        captionTitle="许嵩 · 千古"
        captionSub="MONOCHROME PORTRAIT"
        position={[-4.63, 2.24, -0.35]}
        rotationY={Math.PI / 2}
        scale={0.84}
        label="《千古》许嵩黑白艺术人像海报 · 点击播放《千古》"
        onClick={() => {
          const song = SONGS.find((s) => s.title === '千古');
          if (song) selectSong(song.id, true);
        }}
      />
    </group>
  );
};

export const BookstoreInterior: React.FC = () => {
  return (
    <group>
      <CdShowcaseWall />
      <EastAudioAndNewsLounge />
      <CoffeeBarZone />
      <WestStaircasePhotoGallery />
      <CenterTablesAndGromit />
      <LoftLiteraryZone />
      <VaeEasterEggs />
      <StorekeeperCharacter />
    </group>
  );
};
