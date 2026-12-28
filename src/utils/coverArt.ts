import * as THREE from 'three';
import { ALBUM_MAP } from '../data/albums';
import { Album, CoverMotif, Song } from '../types/archive';

export interface CoverDescriptor {
  key: string;
  title: string;
  subtitle: string;
  yearText: string;
  palette: [string, string, string];
  motif: CoverMotif;
  officialCoverUrl: string;
  localCoverPath: string;
  accentColor: string;
  inheritedFromAlbumTitle: string | null;
}

/**
 * STRICT COVER INHERITANCE RULE:
 * - If song belongs to an album (albumId !== null), ALWAYS return the parent album's cover descriptor.
 * - If song is a standalone single (albumId === null), return its own single cover descriptor.
 */
export function resolveSongCover(song: Song): CoverDescriptor {
  if (song.albumId && ALBUM_MAP[song.albumId]) {
    const album = ALBUM_MAP[song.albumId];
    return {
      key: `album-${album.id}`,
      title: album.title,
      subtitle: album.englishTitle,
      yearText: String(album.year),
      palette: album.palette,
      motif: album.motif,
      officialCoverUrl: album.coverUrl,
      localCoverPath: album.localCoverPath,
      accentColor: album.accentColor,
      inheritedFromAlbumTitle: album.title,
    };
  }

  let motif: CoverMotif = 'midnight-shop';
  let palette: [string, string, string] = ['#0d182e', '#264170', '#f7c26b'];
  if (song.id === 'single-duanqiaocanxue') {
    motif = 'broken-bridge';
    palette = ['#152130', '#4c657d', '#e8f0f7'];
  } else if (song.id === 'single-meiguihuadezangli') {
    motif = 'crimson-rose';
    palette = ['#1f0d14', '#6e2136', '#f2ced6'];
  } else if (song.id === 'single-qihaogongyuan') {
    motif = 'sakura-park';
    palette = ['#241b38', '#6e4575', '#ffd1e3'];
  }

  return {
    key: `single-${song.id}`,
    title: song.title,
    subtitle: 'VAE SINGLE',
    yearText: String(song.year),
    palette,
    motif,
    officialCoverUrl: song.coverUrl,
    localCoverPath: song.localCoverPath,
    accentColor: palette[2],
    inheritedFromAlbumTitle: null,
  };
}

export function resolveAlbumCover(album: Album): CoverDescriptor {
  return {
    key: `album-${album.id}`,
    title: album.title,
    subtitle: album.englishTitle,
    yearText: String(album.year),
    palette: album.palette,
    motif: album.motif,
    officialCoverUrl: album.coverUrl,
    localCoverPath: album.localCoverPath,
    accentColor: album.accentColor,
    inheritedFromAlbumTitle: album.title,
  };
}

const proceduralUrlCache = new Map<string, string>();
const customUrlOverrideCache = new Map<string, string>();
const textureCache = new Map<string, THREE.CanvasTexture>();
const coverListeners = new Set<() => void>();

export function subscribeCoverUpdates(fn: () => void): () => void {
  coverListeners.add(fn);
  return () => coverListeners.delete(fn);
}

function notifyCoverUpdates() {
  coverListeners.forEach((fn) => fn());
}

function drawProceduralCover(ctx: CanvasRenderingContext2D, desc: CoverDescriptor, size: number) {
  const [bgDark, bgMid, fgLight] = desc.palette;
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, bgDark);
  grad.addColorStop(0.58, bgMid);
  grad.addColorStop(1, bgDark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  switch (desc.motif) {
    case 'minimal-wave': {
      ctx.strokeStyle = fgLight;
      for (let w = 0; w < 5; w++) {
        ctx.globalAlpha = 0.22 + w * 0.12;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let x = 32; x <= size - 32; x += 6) {
          const y = size * 0.46 + Math.sin((x / size) * Math.PI * 3.5 + w * 0.7) * (20 + w * 10);
          if (x === 32) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      break;
    }
    case 'misty-moon': {
      const moonGrad = ctx.createRadialGradient(size * 0.68, size * 0.3, 8, size * 0.68, size * 0.3, size * 0.28);
      moonGrad.addColorStop(0, fgLight);
      moonGrad.addColorStop(0.45, 'rgba(220,235,248,0.35)');
      moonGrad.addColorStop(1, 'rgba(220,235,248,0)');
      ctx.fillStyle = moonGrad;
      ctx.beginPath();
      ctx.arc(size * 0.68, size * 0.3, size * 0.28, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'amber-crystal': {
      const cx = size * 0.5;
      const cy = size * 0.42;
      const glow = ctx.createRadialGradient(cx, cy, 12, cx, cy, size * 0.34);
      glow.addColorStop(0, 'rgba(255, 224, 150, 0.92)');
      glow.addColorStop(0.5, 'rgba(218, 124, 28, 0.42)');
      glow.addColorStop(1, 'rgba(36, 19, 7, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = fgLight;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 110);
      ctx.lineTo(cx + 80, cy - 30);
      ctx.lineTo(cx + 58, cy + 84);
      ctx.lineTo(cx - 10, cy + 106);
      ctx.lineTo(cx - 82, cy + 24);
      ctx.lineTo(cx - 64, cy - 68);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'sakura-park': {
      // Glowing park twilight streetlamp + drifting spring sakura petals
      const lampX = size * 0.66;
      const lampY = size * 0.34;
      const halo = ctx.createRadialGradient(lampX, lampY, 6, lampX, lampY, size * 0.28);
      halo.addColorStop(0, 'rgba(255, 232, 180, 0.92)');
      halo.addColorStop(0.45, 'rgba(249, 197, 216, 0.36)');
      halo.addColorStop(1, 'rgba(36, 27, 56, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lampX, lampY, size * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 224, 178, 0.72)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(lampX, lampY + 14);
      ctx.lineTo(lampX, size * 0.86);
      ctx.stroke();
      ctx.fillStyle = '#ffeec8';
      ctx.beginPath();
      ctx.arc(lampX, lampY, 12, 0, Math.PI * 2);
      ctx.fill();
      // Drifting sakura petals
      const petals: [number, number, number, number][] = [
        [0.24, 0.24, 14, -0.4],
        [0.42, 0.18, 11, 0.3],
        [0.32, 0.42, 16, 0.6],
        [0.52, 0.50, 12, -0.5],
        [0.18, 0.56, 13, 0.2],
        [0.78, 0.48, 11, -0.3],
        [0.44, 0.64, 10, 0.5],
      ];
      petals.forEach(([px, py, r, rot]) => {
        ctx.save();
        ctx.translate(size * px, size * py);
        ctx.rotate(rot);
        ctx.fillStyle = 'rgba(255, 214, 232, 0.82)';
        ctx.beginPath();
        ctx.ellipse(0, 0, r, r * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      break;
    }
    case 'broken-bridge': {
      ctx.fillStyle = fgLight;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.arc(size * 0.66, size * 0.28, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = fgLight;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(size * 0.5, size * 0.72, size * 0.28, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      break;
    }
    case 'crimson-rose': {
      const cx = size * 0.5;
      const cy = size * 0.42;
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((i * Math.PI) / 3);
        ctx.fillStyle = i % 2 === 0 ? '#a82848' : '#d65c78';
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.ellipse(0, -48, 36, 62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    default: {
      // Midnight bookstore window glow default
      const lamp = ctx.createRadialGradient(size * 0.5, size * 0.42, 16, size * 0.5, size * 0.42, size * 0.36);
      lamp.addColorStop(0, 'rgba(255, 212, 130, 0.85)');
      lamp.addColorStop(0.55, 'rgba(240, 152, 58, 0.28)');
      lamp.addColorStop(1, 'rgba(12, 21, 40, 0)');
      ctx.fillStyle = lamp;
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = fgLight;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(size * 0.5, size * 0.42, size * 0.22, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();

  // Frame border
  ctx.save();
  ctx.strokeStyle = fgLight;
  ctx.globalAlpha = 0.32;
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, size - 36, size - 36);
  ctx.restore();

  // Bottom dark gradient for crisp typography
  const bandGrad = ctx.createLinearGradient(0, size * 0.64, 0, size);
  bandGrad.addColorStop(0, 'rgba(6, 10, 18, 0)');
  bandGrad.addColorStop(1, 'rgba(6, 10, 18, 0.86)');
  ctx.fillStyle = bandGrad;
  ctx.fillRect(0, size * 0.64, size, size * 0.36);

  ctx.fillStyle = fgLight;
  ctx.globalAlpha = 0.8;
  ctx.font = '500 18px "Noto Sans SC", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('VAE · 许嵩', 34, 52);
  ctx.textAlign = 'right';
  ctx.fillText(desc.yearText, size - 34, 52);

  ctx.globalAlpha = 0.98;
  ctx.fillStyle = '#fff9ee';
  ctx.textAlign = 'left';
  const titleSize = desc.title.length > 6 ? 38 : 48;
  ctx.font = `700 ${titleSize}px "Noto Serif SC", Georgia, serif`;
  ctx.fillText(desc.title, 34, size - 66);

  ctx.globalAlpha = 0.72;
  ctx.fillStyle = fgLight;
  ctx.font = '400 16px "Noto Sans SC", sans-serif';
  ctx.fillText(desc.subtitle, 36, size - 36);
}

export function getProceduralCoverDataUrl(desc: CoverDescriptor): string {
  const existing = proceduralUrlCache.get(desc.key);
  if (existing) return existing;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  drawProceduralCover(ctx, desc, 512);
  const url = canvas.toDataURL('image/png');
  proceduralUrlCache.set(desc.key, url);
  return url;
}

/**
 * Returns the prioritized image source list for a cover:
 * 1) User uploaded custom override
 * 2) Official 600x600 Apple CDN coverUrl (if present)
 * 3) Procedural high-res Canvas cover fallback
 */
export function getPreferredCoverUrl(desc: CoverDescriptor): string {
  const custom = customUrlOverrideCache.get(desc.key);
  if (custom) return custom;
  if (desc.officialCoverUrl) return desc.officialCoverUrl;
  return getProceduralCoverDataUrl(desc);
}

export function setCustomCoverFromFile(desc: CoverDescriptor, file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      customUrlOverrideCache.set(desc.key, dataUrl);
      const tex = textureCache.get(desc.key);
      if (tex) {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = 512;
          canvas.height = 512;
          const ctx = canvas.getContext('2d')!;
          const scale = Math.max(512 / img.naturalWidth, 512 / img.naturalHeight);
          const w = img.naturalWidth * scale;
          const h = img.naturalHeight * scale;
          ctx.drawImage(img, (512 - w) / 2, (512 - h) / 2, w, h);
          tex.image = canvas;
          tex.needsUpdate = true;
          notifyCoverUpdates();
        };
        img.src = dataUrl;
      } else {
        notifyCoverUpdates();
      }
      resolve(dataUrl);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function getCoverTexture(desc: CoverDescriptor): THREE.CanvasTexture {
  const existing = textureCache.get(desc.key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  drawProceduralCover(ctx, desc, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  textureCache.set(desc.key, tex);

  // Upgrade texture asynchronously with official/custom image if CORS allows
  const targetUrl = customUrlOverrideCache.get(desc.key) || desc.officialCoverUrl;
  if (targetUrl) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const scale = Math.max(512 / img.naturalWidth, 512 / img.naturalHeight);
      const w = img.naturalWidth * scale;
      const h = img.naturalHeight * scale;
      ctx.drawImage(img, (512 - w) / 2, (512 - h) / 2, w, h);
      tex.needsUpdate = true;
    };
    img.onerror = () => {
      // Keep procedural artwork seamlessly
    };
    img.src = targetUrl;
  }

  return tex;
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
