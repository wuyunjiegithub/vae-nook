import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SONG_MAP, SONGS } from '../data/songs';
import { useNookStore } from '../store/useNookStore';
import { LyricLine } from '../types/archive';
import { soundEngine } from '../utils/soundEngine';

function formatMmSs(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function getActiveLyricIndex(lines: LyricLine[], currentTime: number, durationSec: number): number {
  if (lines.length === 0) return -1;
  const hasRealTimestamps = lines.some((l) => l.time > 0.5);
  if (hasRealTimestamps) {
    let idx = 0;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].time <= currentTime + 0.25) idx = i;
      else break;
    }
    return idx;
  }
  const ratio = durationSec > 0 ? Math.max(0, Math.min(0.999, currentTime / durationSec)) : 0;
  return Math.floor(ratio * lines.length);
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  baseSize: number,
  weight: string,
  color: string,
  glowColor?: string
) {
  let size = baseSize;
  ctx.font = `${weight} ${size}px "Noto Serif SC", "Microsoft YaHei", serif`;
  while (size > 18 && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = `${weight} ${size}px "Noto Serif SC", "Microsoft YaHei", serif`;
  }
  ctx.save();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (glowColor) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 18;
  }
  ctx.fillText(text, x, y, maxWidth);
  ctx.restore();
}

/**
 * Boutique Illuminated 3D OLED Lyrics Electronic Display Screen mounted on the West Coffee Bar Wall!
 * Displays live synchronized lyrics, song title/album metadata, progress bar, and warm animated EQ bars.
 */
export const WallLyricsScreen: React.FC<{
  position: [number, number, number];
  rotationY?: number;
}> = ({ position, rotationY = Math.PI / 2 }) => {
  const currentSongId = useNookStore((s) => s.currentSongId);
  const isPlaying = useNookStore((s) => s.isPlaying);
  const togglePlay = useNookStore((s) => s.togglePlay);
  const showInteractionToast = useNookStore((s) => s.showInteractionToast);
  const [hovered, setHovered] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastDrawRef = useRef(0);

  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 540;
    canvasRef.current = canvas;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }, []);

  useEffect(() => () => texture.dispose(), [texture]);

  const drawFrame = (elapsedSec: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const st = useNookStore.getState();
    const song = SONG_MAP[st.currentSongId] ?? SONGS[0];
    const customLyrics = st.customLyricsMap[song.id];
    const rawLyrics = (customLyrics && customLyrics.length > 0 ? customLyrics : song.lyrics)
      .map((l) => ({
        ...l,
        text: l.text.replace(/^(男|女|合|许嵩|洛天依)\s*[：:]\s*/, '').trim(),
      }))
      .filter(
        (l) =>
          l.text.length >= 2 &&
          !/^(作词|作曲|编曲|制作人|演唱|词|曲|混音|监制)\s*[：:]/.test(l.text)
      );
    const activeIdx = getActiveLyricIndex(rawLyrics, st.currentTime, song.durationSec);

    const W = canvas.width;
    const H = canvas.height;

    // 1. Deep Obsidian-Midnight OLED Glass Background with Subtle Warm Amber & Twilight Aura
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#0a101d');
    bgGrad.addColorStop(0.5, '#0f1626');
    bgGrad.addColorStop(1, '#17121b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const warmGlow = ctx.createRadialGradient(W * 0.22, H * 0.28, 12, W * 0.22, H * 0.28, 380);
    warmGlow.addColorStop(0, 'rgba(245, 179, 86, 0.16)');
    warmGlow.addColorStop(1, 'rgba(245, 179, 86, 0)');
    ctx.fillStyle = warmGlow;
    ctx.fillRect(0, 0, W, H);

    const coolGlow = ctx.createRadialGradient(W * 0.82, H * 0.72, 10, W * 0.82, H * 0.72, 340);
    coolGlow.addColorStop(0, 'rgba(56, 189, 248, 0.12)');
    coolGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = coolGlow;
    ctx.fillRect(0, 0, W, H);

    // Ultra-fine scanline / architectural dot texture
    ctx.fillStyle = 'rgba(255, 236, 200, 0.022)';
    for (let y = 0; y < H; y += 8) {
      ctx.fillRect(0, y, W, 1);
    }

    // Crisp Inner Champagne Frame & Corner Reticles
    ctx.strokeStyle = 'rgba(232, 194, 122, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, W - 40, H - 40);

    ctx.strokeStyle = 'rgba(252, 211, 138, 0.72)';
    ctx.lineWidth = 3;
    const cl = 22;
    // Four golden corner ticks
    ctx.beginPath();
    ctx.moveTo(20, 20 + cl); ctx.lineTo(20, 20); ctx.lineTo(20 + cl, 20);
    ctx.moveTo(W - 20 - cl, 20); ctx.lineTo(W - 20, 20); ctx.lineTo(W - 20, 20 + cl);
    ctx.moveTo(20, H - 20 - cl); ctx.lineTo(20, H - 20); ctx.lineTo(20 + cl, H - 20);
    ctx.moveTo(W - 20 - cl, H - 20); ctx.lineTo(W - 20, H - 20); ctx.lineTo(W - 20, H - 20 - cl);
    ctx.stroke();

    // 2. Top Header Bar: Status Pill + Song Title + Album + Time
    const pulse = st.isPlaying ? 0.65 + Math.sin(elapsedSec * 4.5) * 0.35 : 0.4;
    ctx.save();
    ctx.fillStyle = st.isPlaying ? `rgba(251, 191, 36, ${pulse})` : 'rgba(148, 163, 184, 0.7)';
    ctx.beginPath();
    ctx.arc(54, 62, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 18px "Segoe UI", sans-serif';
    ctx.fillStyle = st.isPlaying ? '#fcd38a' : '#94a3b8';
    ctx.fillText(st.isPlaying ? 'NOW PLAYING  ·  VAE NOOK HI-FI' : 'PAUSED  ·  VAE NOOK HI-FI', 72, 62);

    ctx.textAlign = 'right';
    ctx.font = '600 20px "Consolas", "Segoe UI", monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`${formatMmSs(st.currentTime)}  /  ${song.durationFormatted}`, W - 46, 62);

    // Song Title & Album Subline
    ctx.textAlign = 'left';
    ctx.font = '700 34px "Noto Serif SC", "Microsoft YaHei", serif';
    ctx.fillStyle = '#fff7e6';
    const titleStr = `《${song.title}》`;
    ctx.fillText(titleStr, 46, 114, 560);

    ctx.textAlign = 'right';
    ctx.font = '500 20px "Noto Serif SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = 'rgba(252, 211, 138, 0.85)';
    const metaStr = `${song.artist}${song.albumTitle ? ` · 《${song.albumTitle}》` : ' · 独立单曲'} · ${song.year}`;
    ctx.fillText(metaStr, W - 46, 114, 420);

    // Subtle Hairline Divider
    const divGrad = ctx.createLinearGradient(44, 0, W - 44, 0);
    divGrad.addColorStop(0, 'rgba(252, 211, 138, 0.05)');
    divGrad.addColorStop(0.5, 'rgba(252, 211, 138, 0.45)');
    divGrad.addColorStop(1, 'rgba(252, 211, 138, 0.05)');
    ctx.fillStyle = divGrad;
    ctx.fillRect(44, 145, W - 88, 2);

    // 3. Center Synced Lyrics Stage (Prev / Highlighted Active / Next / Next+1)
    if (rawLyrics.length > 0 && activeIdx >= 0) {
      const prevLine = activeIdx > 0 ? rawLyrics[activeIdx - 1].text : '';
      const currLine = rawLyrics[activeIdx].text;
      const nextLine1 = activeIdx + 1 < rawLyrics.length ? rawLyrics[activeIdx + 1].text : '';
      const nextLine2 = activeIdx + 2 < rawLyrics.length ? rawLyrics[activeIdx + 2].text : '';

      // Warm Soft Illuminated Spotlight Band behind the Active Lyric Line
      const bandGrad = ctx.createLinearGradient(64, 0, W - 64, 0);
      bandGrad.addColorStop(0, 'rgba(251, 191, 36, 0.0)');
      bandGrad.addColorStop(0.2, 'rgba(251, 191, 36, 0.13)');
      bandGrad.addColorStop(0.5, 'rgba(253, 224, 140, 0.20)');
      bandGrad.addColorStop(0.8, 'rgba(251, 191, 36, 0.13)');
      bandGrad.addColorStop(1, 'rgba(251, 191, 36, 0.0)');
      ctx.fillStyle = bandGrad;
      ctx.fillRect(56, 240, W - 112, 74);

      if (prevLine) {
        drawFittedText(ctx, prevLine, W / 2, 200, W - 120, 26, '400', 'rgba(186, 202, 222, 0.56)');
      }
      drawFittedText(
        ctx,
        currLine,
        W / 2,
        278,
        W - 108,
        42,
        '700',
        '#ffefc2',
        'rgba(251, 191, 36, 0.85)'
      );
      if (nextLine1) {
        drawFittedText(ctx, nextLine1, W / 2, 344, W - 120, 27, '500', 'rgba(226, 236, 248, 0.80)');
      }
      if (nextLine2) {
        drawFittedText(ctx, nextLine2, W / 2, 392, W - 130, 23, '400', 'rgba(176, 194, 214, 0.45)');
      }
    } else {
      // Fallback poetic song intro when pure instrumental/no lyrics
      drawFittedText(
        ctx,
        song.intro || '深夜书店 · 静听许嵩的每一句诗意旋律',
        W / 2,
        278,
        W - 120,
        30,
        '500',
        '#fde68a',
        'rgba(251, 191, 36, 0.5)'
      );
    }

    // 4. Bottom Animated 32-Bar Audio Spectrum Visualizer + Progress Track
    const barCount = 32;
    const barAreaW = W - 120;
    const barGap = barAreaW / barCount;
    for (let i = 0; i < barCount; i++) {
      const wave = st.isPlaying
        ? 0.24 +
          0.42 * Math.abs(Math.sin(elapsedSec * (3.2 + (i % 5) * 0.45) + i * 0.62)) +
          0.34 * Math.abs(Math.cos(elapsedSec * 2.1 + i * 0.31))
        : 0.14 + 0.08 * Math.sin(i * 0.5);
      const bh = Math.max(6, wave * 42);
      const bx = 60 + i * barGap + barGap * 0.22;
      const bw = Math.max(6, barGap * 0.54);
      const by = 472 - bh;
      const barGrad = ctx.createLinearGradient(0, by, 0, 472);
      barGrad.addColorStop(0, i % 4 === 0 ? '#7dd3fc' : '#fde68a');
      barGrad.addColorStop(1, 'rgba(217, 119, 6, 0.35)');
      ctx.fillStyle = barGrad;
      ctx.fillRect(bx, by, bw, bh);
    }

    // Sleek Golden Progress Track
    const progress = song.durationSec > 0 ? Math.min(1, st.currentTime / song.durationSec) : 0;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(60, 492, W - 120, 6);
    const progW = (W - 120) * progress;
    const pGrad = ctx.createLinearGradient(60, 0, W - 60, 0);
    pGrad.addColorStop(0, '#f59e0b');
    pGrad.addColorStop(1, '#fef08a');
    ctx.fillStyle = pGrad;
    ctx.fillRect(60, 492, progW, 6);

    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(60 + progW, 495, 7, 0, Math.PI * 2);
    ctx.fill();

    texture.needsUpdate = true;
  };

  // Immediate refresh whenever song or play-state toggles
  useEffect(() => {
    drawFrame(performance.now() * 0.001);
  }, [currentSongId, isPlaying]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const interval = isPlaying ? 0.16 : 0.65;
    if (t - lastDrawRef.current >= interval) {
      lastDrawRef.current = t;
      drawFrame(t);
    }
  });

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        if (e.delta > 6 || useNookStore.getState().viewSpace === 'outdoor') return;
        e.stopPropagation();
        soundEngine.playCdClickSfx();
        const nextPlaying = !useNookStore.getState().isPlaying;
        const song = SONG_MAP[useNookStore.getState().currentSongId] ?? SONGS[0];
        togglePlay();
        showInteractionToast(
          nextPlaying ? `📺 歌词屏：正在播放《${song.title}》` : `📺 歌词屏：已暂停《${song.title}》`
        );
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
      {/* Subtle Warm Ambient Backlight Halo behind the Wall Display */}
      <mesh position={[0, 0, -0.022]}>
        <planeGeometry args={[1.72, 1.02]} />
        <meshBasicMaterial
          color="#fbbf24"
          transparent
          opacity={hovered ? 0.24 : 0.14}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Stepped Dark-Walnut Rear Enclosure */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.62, 0.90, 0.048]} />
        <meshStandardMaterial color="#3d271a" roughness={0.68} />
      </mesh>

      {/* Brushed Champagne-Brass Inner Architectural Bezel */}
      <mesh position={[0, 0, 0.018]}>
        <boxGeometry args={[1.55, 0.835, 0.022]} />
        <meshStandardMaterial
          color="#d9b672"
          metalness={0.82}
          roughness={0.26}
          emissive="#8c6220"
          emissiveIntensity={hovered ? 0.28 : 0.08}
        />
      </mesh>

      {/* Recessed Luminous OLED Lyrics Canvas Faceplate (matte anti-glare OLED surface!) */}
      <mesh position={[0, 0, 0.032]}>
        <planeGeometry args={[1.48, 0.78]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>

      {/* Miniature Brass Bottom Nameplate & Live Power LED */}
      <mesh position={[0, -0.435, 0.028]}>
        <boxGeometry args={[0.34, 0.024, 0.012]} />
        <meshStandardMaterial color="#d4ad64" metalness={0.85} roughness={0.24} />
      </mesh>
      <mesh position={[0.68, -0.432, 0.032]}>
        <sphereGeometry args={[0.009, 8, 8]} />
        <meshStandardMaterial
          color={isPlaying ? '#fde047' : '#94a3b8'}
          emissive={isPlaying ? '#f59e0b' : '#475569'}
          emissiveIntensity={isPlaying ? 2.2 : 0.4}
          toneMapped={false}
        />
      </mesh>

      {/* Gentle Soft Warm Screen Glow Light cast downward onto Bar Counter (zero specular glare on screen!) */}
      <pointLight position={[0, -0.52, 0.45]} color="#ffd996" intensity={0.65} distance={2.8} decay={2} />
    </group>
  );
};
