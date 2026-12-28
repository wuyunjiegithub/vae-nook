import * as THREE from 'three';

/**
 * High-craft procedural textures for 《深夜书店 · Vae Nook》.
 * Focuses on quiet, literary, healing, independent-bookstore aesthetics:
 * warm washi/ivory signage, readable vertical book spines, hand-troweled plaster,
 * layered shingles, oak planks, stone pavers, and cafe menu boards.
 */

function makeCanvas(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d')! };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Warm hand-troweled cream stucco plaster wall */
export function createPlasterTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#efe6d8';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 48; i++) {
    const x = (i * 97) % 512;
    const y = (i * 151) % 512;
    const r = 45 + (i % 5) * 24;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(214, 196, 170, 0.14)' : 'rgba(255, 251, 242, 0.18)');
    g.addColorStop(1, 'rgba(239, 230, 216, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  }

  for (let i = 0; i < 3200; i++) {
    const x = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
    const y = ((Math.sin(i * 78.233) * 43758.5453) % 1 + 1) % 1;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 108, 86, 0.055)' : 'rgba(255, 252, 245, 0.075)';
    ctx.fillRect(x * 512, y * 512, 2, 2);
  }

  return finalizeTexture(canvas, 2, 2);
}

/** Textured stone & warm masonry dado base */
export function createStoneDadoTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 256);
  ctx.fillStyle = '#a89c8e';
  ctx.fillRect(0, 0, 512, 256);

  const rows = 6;
  const cols = 8;
  const rh = 256 / rows;
  const cw = 512 / cols;
  const shades = ['#d1c6b6', '#c6b9a7', '#d8cebd', '#c0b29f', '#cbbda9'];

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : cw / 2;
    for (let c = -1; c <= cols; c++) {
      const bx = c * cw + offset + 2;
      const by = r * rh + 2;
      ctx.fillStyle = shades[(r * 7 + c * 3 + 20) % shades.length];
      ctx.fillRect(bx, by, cw - 4, rh - 4);
      ctx.fillStyle = 'rgba(255,250,242,0.18)';
      ctx.fillRect(bx, by, cw - 4, 3);
      ctx.fillStyle = 'rgba(72,58,46,0.12)';
      ctx.fillRect(bx, by + rh - 7, cw - 4, 3);
    }
  }
  return finalizeTexture(canvas, 3, 1);
}

/** Layered muted slate-cedar roof shingles */
export function createRoofShingleTexture(isWinter: boolean): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = isWinter ? '#eff6fd' : '#433a39';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 14;
  const cols = 10;
  const rh = 512 / rows;
  const cw = 512 / cols;
  const tones = isWinter
    ? ['#f7fbff', '#eef6fd', '#ffffff', '#e6f1fb']
    : ['#544846', '#4a403e', '#5e504d', '#4f4442', '#443a38'];

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw / 2);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off;
      const y = r * rh;
      ctx.fillStyle = tones[(r * 5 + c * 3 + 30) % tones.length];
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 1, cw - 4, rh - 2, [0, 0, 10, 10]);
      ctx.fill();
      ctx.fillStyle = isWinter ? 'rgba(176,204,228,0.14)' : 'rgba(15,10,10,0.34)';
      ctx.fillRect(x + 2, y + rh - 4, cw - 4, 3);
    }
  }

  return finalizeTexture(canvas, 3, 2);
}

/** Warm oak interior floorboards */
export function createWoodPlankTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#8f6646';
  ctx.fillRect(0, 0, 512, 512);

  const planks = 12;
  const ph = 512 / planks;
  const woodTones = ['#9d7250', '#8f6544', '#a77c58', '#956b4b', '#875f40'];

  for (let p = 0; p < planks; p++) {
    ctx.fillStyle = woodTones[p % woodTones.length];
    ctx.fillRect(0, p * ph + 1, 512, ph - 2);
    ctx.strokeStyle = 'rgba(56, 34, 18, 0.14)';
    ctx.lineWidth = 1;
    for (let g = 0; g < 4; g++) {
      ctx.beginPath();
      ctx.moveTo(0, p * ph + 6 + g * 9);
      ctx.bezierCurveTo(170, p * ph + 3 + g * 9, 340, p * ph + 9 + g * 9, 512, p * ph + 6 + g * 9);
      ctx.stroke();
    }
    const seamX = ((p * 173 + 80) % 440) + 36;
    ctx.fillStyle = 'rgba(42, 24, 12, 0.35)';
    ctx.fillRect(seamX, p * ph, 2, ph);
    ctx.fillRect(0, p * ph, 512, 2);
  }
  return finalizeTexture(canvas, 2, 2);
}

/** Quiet stone plaza pavers for the solitary bookstore island */
export function createSidewalkPaverTexture(isWinter: boolean): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = isWinter ? '#ddeaf5' : '#6c6864';
  ctx.fillRect(0, 0, 512, 512);

  const grid = 8;
  const cell = 512 / grid;
  const shades = isWinter
    ? ['#f4f9fe', '#ecf4fc', '#fafdff', '#e5eff9']
    : ['#8c867e', '#827c74', '#948e85', '#7b766f', '#89837b'];

  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      ctx.fillStyle = shades[(r * 5 + c * 7) % shades.length];
      ctx.fillRect(c * cell + 2, r * cell + 2, cell - 4, cell - 4);
      ctx.fillStyle = isWinter ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.06)';
      ctx.fillRect(c * cell + 2, r * cell + 2, cell - 4, 3);
    }
  }
  return finalizeTexture(canvas, 4, 4);
}

/** Minimalist poetic emblem: Crescent Moon + Open Book wings */
function drawLiteraryEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.8, radius * 0.065);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.globalAlpha = 0.32;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.arc(cx, cy - radius * 0.24, radius * 0.27, 0.35 * Math.PI, 1.85 * Math.PI);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx + radius * 0.22, cy - radius * 0.35, radius * 0.045, 0, Math.PI * 2);
  ctx.fill();

  const by = cy + radius * 0.32;
  const bw = radius * 0.56;
  ctx.beginPath();
  ctx.moveTo(cx, by + radius * 0.06);
  ctx.quadraticCurveTo(cx - bw * 0.52, by - radius * 0.16, cx - bw, by + radius * 0.04);
  ctx.moveTo(cx, by + radius * 0.06);
  ctx.quadraticCurveTo(cx + bw * 0.52, by - radius * 0.16, cx + bw, by + radius * 0.04);
  ctx.stroke();

  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.moveTo(cx, by + radius * 0.18);
  ctx.quadraticCurveTo(cx - bw * 0.5, by, cx - bw * 0.92, by + radius * 0.18);
  ctx.moveTo(cx, by + radius * 0.18);
  ctx.quadraticCurveTo(cx + bw * 0.5, by, cx + bw * 0.92, by + radius * 0.18);
  ctx.stroke();

  ctx.restore();
}

/**
 * ULTRA-LITERARY MAIN STOREFRONT PLAQUE:
 * Inspired by Kyoto & Shanghai quiet independent bookshops —
 * Warm rice-paper / hinoki-cream matte surface, delicate dark ink-charcoal serif calligraphy,
 * tiny crescent-book emblem, understated vermilion seal ("嵩"), generous negative space.
 */
export function createLiterarySignTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 240);

  // Soft warm rice-paper / linen-ivory background
  const bg = ctx.createLinearGradient(0, 0, 1024, 240);
  bg.addColorStop(0, '#f5ecdc');
  bg.addColorStop(0.5, '#fbf4e7');
  bg.addColorStop(1, '#f1e7d5');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 240);

  // Subtle washi fiber specks
  ctx.fillStyle = 'rgba(138, 114, 86, 0.06)';
  for (let i = 0; i < 420; i++) {
    const x = ((Math.sin(i * 19.31) * 43758.5453) % 1 + 1) % 1;
    const y = ((Math.sin(i * 91.17) * 43758.5453) % 1 + 1) % 1;
    ctx.fillRect(x * 1024, y * 240, 3, 1.5);
  }

  // Whisper-thin dark bronze hairline inset border
  ctx.strokeStyle = 'rgba(92, 74, 58, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, 992, 208);

  // Delicate emblem in warm charcoal ink
  drawLiteraryEmblem(ctx, 118, 120, 48, '#3d332c');

  // Hairline vertical rule
  ctx.strokeStyle = 'rgba(92, 74, 58, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(200, 56);
  ctx.lineTo(200, 184);
  ctx.stroke();

  // Quiet, refined ink serif title with generous whitespace
  ctx.fillStyle = '#2d2520';
  ctx.font = '400 72px "Noto Serif SC", "Songti SC", Georgia, serif';
  ctx.textAlign = 'left';
  ['深', '夜', '书', '店'].forEach((ch, idx) => {
    ctx.fillText(ch, 260 + idx * 142, 130);
  });

  // Understated tiny vermilion artist seal ("嵩")
  ctx.save();
  ctx.strokeStyle = 'rgba(176, 70, 54, 0.85)';
  ctx.fillStyle = 'rgba(176, 70, 54, 0.08)';
  ctx.lineWidth = 2;
  ctx.fillRect(850, 74, 46, 46);
  ctx.strokeRect(850, 74, 46, 46);
  ctx.fillStyle = '#b04636';
  ctx.font = '500 26px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText('嵩', 873, 106);
  ctx.restore();

  // Whisper-quiet subtitle
  ctx.fillStyle = 'rgba(92, 74, 58, 0.72)';
  ctx.font = '300 20px "Noto Serif SC", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('M I D N I G H T   B O O K S T O R E   ·   音 乐 、 随 笔 与 留 灯 处', 262, 186);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Soft Japanese washi-paper glowing corner lantern banner */
export function createHangingPlaqueTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 440);

  const bg = ctx.createLinearGradient(0, 0, 0, 440);
  bg.addColorStop(0, '#fbf3e4');
  bg.addColorStop(1, '#f0e3cc');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 440);

  ctx.strokeStyle = 'rgba(84, 68, 54, 0.28)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(14, 14, 228, 412);

  drawLiteraryEmblem(ctx, 128, 86, 40, '#3e332b');

  ctx.fillStyle = '#2d2520';
  ctx.font = '500 44px "Noto Serif SC", Georgia, serif';
  ctx.textAlign = 'center';
  ['深', '夜', '书', '店'].forEach((ch, idx) => {
    ctx.fillText(ch, 128, 198 + idx * 50);
  });

  // Small sage-green horizontal divider + subtle English
  ctx.strokeStyle = 'rgba(85, 112, 99, 0.5)';
  ctx.beginPath();
  ctx.moveTo(78, 374);
  ctx.lineTo(178, 374);
  ctx.stroke();

  ctx.fillStyle = 'rgba(84, 68, 54, 0.65)';
  ctx.font = '400 15px "Noto Serif SC", serif';
  ctx.fillText('VAE NOOK', 128, 402);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Poetic natural-wood sidewalk easel board */
export function createPoeticEaselTexture(songTitle: string): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(320, 440);

  ctx.fillStyle = '#f5ecdd';
  ctx.fillRect(0, 0, 320, 440);

  ctx.strokeStyle = 'rgba(92, 74, 58, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, 288, 408);

  drawLiteraryEmblem(ctx, 160, 72, 26, '#4a3d33');

  ctx.fillStyle = 'rgba(92, 74, 58, 0.78)';
  ctx.font = '400 18px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText('今 夜 留 声', 160, 134);

  ctx.fillStyle = '#2a221d';
  const size = songTitle.length > 6 ? 26 : 32;
  ctx.font = `600 ${size}px "Noto Serif SC", serif`;
  ctx.fillText(`《${songTitle}》`, 160, 194);

  ctx.fillStyle = '#6e5c4c';
  ctx.font = '400 18px "Noto Serif SC", serif';
  ctx.fillText('许嵩 · Vae', 160, 238);

  ctx.strokeStyle = 'rgba(92, 74, 58, 0.22)';
  ctx.beginPath();
  ctx.moveTo(76, 274);
  ctx.lineTo(244, 274);
  ctx.stroke();

  ctx.fillStyle = '#4a3d33';
  ctx.font = '400 17px "Noto Serif SC", serif';
  ctx.fillText('书中无黄金屋', 160, 316);
  ctx.fillText('却有一盏不打烊的灯', 160, 350);

  ctx.fillStyle = 'rgba(85, 112, 99, 0.85)';
  ctx.font = '400 14px "Noto Sans SC", sans-serif';
  ctx.fillText('唱片 · 随笔 · 手冲咖啡', 160, 396);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Crisp Readable 3D Book Spine Texture!
 * Renders authentic vertical book title typography, publisher bands, and optional golden marker
 * for Xu Song's featured essays on the densely packed 2nd-floor bookstore shelves.
 */
const spineTextureCache = new Map<string, THREE.CanvasTexture>();

export function getBookSpineTexture(
  title: string,
  bgColor: string,
  isFeatured = false
): THREE.CanvasTexture {
  const key = `${title}|${bgColor}|${isFeatured ? '1' : '0'}`;
  const cached = spineTextureCache.get(key);
  if (cached) return cached;

  const { canvas, ctx } = makeCanvas(96, 360);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 96, 360);

  // Subtle cloth binding vertical shading on edges
  const grad = ctx.createLinearGradient(0, 0, 96, 0);
  grad.addColorStop(0, 'rgba(0,0,0,0.28)');
  grad.addColorStop(0.18, 'rgba(255,255,255,0.08)');
  grad.addColorStop(0.82, 'rgba(255,255,255,0.03)');
  grad.addColorStop(1, 'rgba(0,0,0,0.32)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 360);

  // Top & bottom decorative foil bands
  const bandColor = isFeatured ? '#f2d08a' : 'rgba(245, 232, 208, 0.45)';
  ctx.fillStyle = bandColor;
  ctx.fillRect(8, 22, 80, isFeatured ? 6 : 3);
  ctx.fillRect(8, 34, 80, 2);
  ctx.fillRect(8, 326, 80, 2);
  ctx.fillRect(8, 334, 80, isFeatured ? 5 : 3);

  // Small gold star/tag at top if featured Xu Song article
  if (isFeatured) {
    ctx.fillStyle = '#f5d284';
    ctx.font = '600 18px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText('嵩', 48, 62);
  }

  // Vertical crisp book title calligraphy
  const clean = title.replace(/[《》·]/g, '').slice(0, 7);
  const chars = Array.from(clean);
  const startY = isFeatured ? 100 : 78;
  const maxSpan = isFeatured ? 205 : 225;
  const step = Math.min(36, maxSpan / Math.max(chars.length, 1));
  const fontSize = Math.min(30, Math.max(19, Math.floor(step * 0.85)));

  ctx.fillStyle = isFeatured ? '#fff5dc' : '#f4ebdc';
  ctx.font = `${isFeatured ? '700' : '500'} ${fontSize}px "Noto Serif SC", "Songti SC", serif`;
  ctx.textAlign = 'center';
  chars.forEach((ch, i) => {
    ctx.fillText(ch, 48, startY + i * step);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  spineTextureCache.set(key, tex);
  return tex;
}

/** Cozy cafe menu chalkboard behind the coffee counter */
export function createCafeMenuTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(360, 220);
  ctx.fillStyle = '#222826';
  ctx.fillRect(0, 0, 360, 220);
  ctx.strokeStyle = 'rgba(240, 222, 188, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, 340, 200);

  ctx.fillStyle = '#f0d296';
  ctx.font = '600 22px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText('— 深夜手冲菜单 —', 180, 44);

  const items = [
    ['耶加雪菲 · 手冲', '¥ 32'],
    ['燕麦拿铁 · 热', '¥ 28'],
    ['桂花乌龙 · 茶', '¥ 26'],
    ['海盐焦糖蛋糕', '¥ 24'],
  ];
  ctx.font = '400 18px "Noto Serif SC", serif';
  items.forEach(([name, price], i) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f2e8d5';
    ctx.fillText(name, 34, 88 + i * 32);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#e6c583';
    ctx.fillText(price, 326, 88 + i * 32);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Stylized Anime / Cartoon Glass Reflection Sheen Texture:
 * Soft diagonal icy-blue & white specular reflection streaks so windows look unmistakably like
 * real glossy reflective glass (never invisible "missing wall" air!).
 */
let cachedGlassTex: THREE.CanvasTexture | null = null;
export function getCartoonGlassTexture(): THREE.CanvasTexture {
  if (cachedGlassTex) return cachedGlassTex;
  const { canvas, ctx } = makeCanvas(512, 512);

  // Subtle tinted glass edge vignette
  const base = ctx.createLinearGradient(0, 0, 512, 512);
  base.addColorStop(0, 'rgba(195, 226, 250, 0.24)');
  base.addColorStop(0.5, 'rgba(218, 238, 255, 0.12)');
  base.addColorStop(1, 'rgba(165, 206, 238, 0.26)');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Crisp cartoon diagonal glass reflection streaks!
  ctx.save();
  ctx.translate(256, 256);
  ctx.rotate(-Math.PI / 4);
  const streaks = [
    { x: -180, w: 46, alpha: 0.28 },
    { x: -115, w: 16, alpha: 0.22 },
    { x: 45, w: 64, alpha: 0.2 },
    { x: 132, w: 18, alpha: 0.18 },
  ];
  streaks.forEach((s) => {
    const g = ctx.createLinearGradient(s.x, 0, s.x + s.w, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, `rgba(255,255,255,${s.alpha})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(s.x, -420, s.w, 840);
  });
  ctx.restore();

  // Subtle specular rim frame inside glass edges
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 504);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedGlassTex = tex;
  return tex;
}

/**
 * Boutique Viral "网红" Integrated Wall Wordmark (Transparent Background!):
 * Floats directly on the curved cream plaster parapet — NO traditional clunky rectangular signboard!
 */
export function createBoutiqueWordmarkTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 240);
  ctx.clearRect(0, 0, 1024, 240);

  // Soft warm architectural wall-wash halo behind sculptural brushed-gold letters
  ctx.save();
  ctx.shadowColor = 'rgba(255, 198, 102, 0.92)';
  ctx.shadowBlur = 22;

  drawLiteraryEmblem(ctx, 148, 120, 54, '#fff2d2');

  // Sculptural backlit brushed-champagne calligraphy directly floating on plaster wall
  ctx.fillStyle = '#fff6e0';
  ctx.font = '500 86px "Noto Serif SC", "Songti SC", Georgia, serif';
  ctx.textAlign = 'left';
  ['深', '夜', '书', '店'].forEach((ch, idx) => {
    ctx.fillText(ch, 242 + idx * 144, 134);
  });

  // Chic vermilion seal dot ("嵩")
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#d45c4a';
  ctx.beginPath();
  ctx.arc(854, 96, 23, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff8ee';
  ctx.font = '600 22px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText('嵩', 854, 105);

  // Airy boutique English script
  ctx.shadowColor = 'rgba(255, 198, 102, 0.7)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#f5dfb0';
  ctx.font = '400 24px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('V A E   N O O K   ·   B O O K S ,   C O F F E E   &   V I N Y L', 246, 192);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Instagrammable Warm Glowing Window Neon Line-Art Motif hanging inside the storefront glass */
export function createWindowNeonTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 320);
  ctx.clearRect(0, 0, 512, 320);

  ctx.shadowColor = '#ffbe5c';
  ctx.shadowBlur = 18;
  ctx.strokeStyle = '#ffebc2';
  ctx.fillStyle = '#fff5dc';
  ctx.lineWidth = 4;

  // Crescent moon & tiny stars
  ctx.beginPath();
  ctx.arc(110, 118, 42, 0.35 * Math.PI, 1.85 * Math.PI);
  ctx.stroke();

  ctx.font = 'italic 500 58px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Vae Nook', 168, 132);

  ctx.font = '400 30px "Noto Serif SC", serif';
  ctx.fillStyle = '#ffd994';
  ctx.fillText('留 一 盏 不 打 烊 的 灯', 152, 196);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Curated Framed Xu Song Art & Concert Posters inside the Bookstore (4 variants) */
export function createVaePosterTexture(
  variant: 'tour' | 'anbo' | 'midnight' | 'haishang'
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(380, 540);

  const configs = {
    tour: {
      bg1: '#111c2b',
      bg2: '#2d4c66',
      accent: '#e6f2fa',
      badge: 'VAE CONCERT TOUR',
      title: '呼吸之野',
      sub: '全国巡回演唱会 · 纪念海报',
      quote: '“在旷野之中，听见彼此的心跳”',
      year: '2024–2025',
    },
    anbo: {
      bg1: '#261409',
      bg2: '#8a4c17',
      accent: '#ffe3a8',
      badge: '9TH STUDIO ALBUM',
      title: '安泊猜想',
      sub: 'AMBER CONJECTURE · 全新创作大碟',
      quote: '“在二倍速时代，把感受凝结成琥珀”',
      year: '2026',
    },
    midnight: {
      bg1: '#10192e',
      bg2: '#283f6b',
      accent: '#fcd88d',
      badge: 'MIDNIGHT BOOKSTORE',
      title: '深夜书店',
      sub: '白色情人节 · 书店主题特展',
      quote: '“霍金为你写出时间简史，我愿为你写出一首小诗”',
      year: '2017 · VAE',
    },
    haishang: {
      bg1: '#173642',
      bg2: '#39737a',
      accent: '#f5efe2',
      badge: 'PHOTOGRAPHY & ESSAYS',
      title: '海上灵光',
      sub: '希腊摄影随笔集 · 图文特展',
      quote: '“能撩拨情绪的音乐，一定是富有画面感的”',
      year: '2013',
    },
  }[variant];

  const grad = ctx.createLinearGradient(0, 0, 380, 540);
  grad.addColorStop(0, configs.bg1);
  grad.addColorStop(0.65, configs.bg2);
  grad.addColorStop(1, configs.bg1);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 380, 540);

  // Decorative geometric art centerpiece
  ctx.save();
  ctx.strokeStyle = configs.accent;
  ctx.fillStyle = configs.accent;
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.arc(190, 225, 118, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(190, 225, 96, 0, Math.PI * 2);
  ctx.stroke();
  drawLiteraryEmblem(ctx, 190, 225, 58, configs.accent);
  ctx.restore();

  // Outer fine poster border
  ctx.strokeStyle = 'rgba(255, 245, 225, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 344, 504);

  // Top badge & year
  ctx.fillStyle = configs.accent;
  ctx.font = '500 15px "Noto Sans SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${configs.badge} · ${configs.year}`, 190, 62);

  // Poster Hero Title
  ctx.fillStyle = '#fff9ee';
  ctx.font = '700 54px "Noto Serif SC", Georgia, serif';
  ctx.fillText(configs.title, 190, 412);

  ctx.fillStyle = configs.accent;
  ctx.font = '400 17px "Noto Sans SC", sans-serif';
  ctx.fillText(configs.sub, 190, 448);

  ctx.fillStyle = 'rgba(255, 248, 232, 0.78)';
  ctx.font = 'italic 300 14px "Noto Serif SC", serif';
  ctx.fillText(configs.quote, 190, 488);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Cork Bulletin Pinboard inside the Bookstore with Xu Song News, Tickets & Postcards */
export function createBulletinBoardTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 340);

  // Warm cork texture
  ctx.fillStyle = '#b88b5e';
  ctx.fillRect(0, 0, 512, 340);
  for (let i = 0; i < 1800; i++) {
    const x = ((Math.sin(i * 17.1) * 43758.5) % 1 + 1) % 1;
    const y = ((Math.sin(i * 63.7) * 43758.5) % 1 + 1) % 1;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(92,58,28,0.16)' : 'rgba(245,220,185,0.14)';
    ctx.fillRect(x * 512, y * 340, 3, 2);
  }

  // Header tape banner
  ctx.fillStyle = '#2d241f';
  ctx.fillRect(110, 16, 292, 38);
  ctx.fillStyle = '#f8e6c4';
  ctx.font = '600 20px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText('✦ 许嵩音乐资讯 · 书店公告栏 ✦', 256, 42);

  // Pinned Note Cards
  const notes = [
    { x: 26, y: 74, w: 144, h: 112, col: '#fdf4df', rot: -0.04, title: '2026 新专', body: '《安泊猜想》\n9首全创作上线' },
    { x: 186, y: 72, w: 146, h: 118, col: '#e8f3ee', rot: 0.03, title: '巡演纪念票', body: '呼吸之野 Tour\n全场大合唱' },
    { x: 348, y: 76, w: 138, h: 108, col: '#faeae8', rot: -0.02, title: '格洛米日记', body: '柯基今日值班\n欢迎摸摸头' },
    { x: 42, y: 204, w: 200, h: 108, col: '#f5efe6', rot: 0.02, title: '深夜读诗会', body: '二楼书架收录 8 篇\n许嵩随笔与《海上灵光》' },
    { x: 268, y: 202, w: 210, h: 110, col: '#eef2fa', rot: -0.03, title: '唱片档案馆', body: '9张专辑 + 40首单曲\n点击专辑展开全息歌单' },
  ];

  notes.forEach((n) => {
    ctx.save();
    ctx.translate(n.x + n.w / 2, n.y + n.h / 2);
    ctx.rotate(n.rot);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(-n.w / 2 + 4, -n.h / 2 + 5, n.w, n.h);
    ctx.fillStyle = n.col;
    ctx.fillRect(-n.w / 2, -n.h / 2, n.w, n.h);
    // Red pushpin dot
    ctx.fillStyle = '#c95042';
    ctx.beginPath();
    ctx.arc(0, -n.h / 2 + 10, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e2520';
    ctx.font = '700 17px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText(n.title, 0, -n.h / 2 + 38);
    ctx.fillStyle = '#5c4d42';
    ctx.font = '400 14px "Noto Sans SC", sans-serif';
    n.body.split('\n').forEach((line, idx) => {
      ctx.fillText(line, 0, -n.h / 2 + 66 + idx * 22);
    });
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}


const realPosterCache = new Map<string, THREE.CanvasTexture>();

/**
 * Curated Gallery-Framed Real Photograph Poster of Xu Song (许嵩本人实拍写真/专辑摄影海报).
 * Loads high-res local photo from /posters/*.jpg with zero aspect-ratio distortion inside
 * a warm cream museum passe-partout matte and minimal exhibition caption.
 */
export function getRealPhotoPosterTexture(
  imagePath: string,
  title: string,
  subtitle: string
): THREE.CanvasTexture {
  const key = `${imagePath}|${title}|${subtitle}`;
  const cached = realPosterCache.get(key);
  if (cached) return cached;

  const { canvas, ctx } = makeCanvas(512, 640);

  const drawFrameBase = () => {
    // Warm museum cream gallery mat paper
    ctx.fillStyle = '#f5eee0';
    ctx.fillRect(0, 0, 512, 640);

    // Subtle paper grain
    for (let i = 0; i < 650; i++) {
      const gx = ((Math.sin(i * 23.1) * 43758.5) % 1 + 1) % 1;
      const gy = ((Math.sin(i * 47.9) * 43758.5) % 1 + 1) % 1;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(92,68,42,0.035)' : 'rgba(255,255,255,0.045)';
      ctx.fillRect(gx * 512, gy * 640, 2, 2);
    }

    // Thin matte bevel recess around 452x452 real photo window
    ctx.strokeStyle = 'rgba(130, 102, 70, 0.42)';
    ctx.lineWidth = 2;
    ctx.strokeRect(29, 31, 454, 454);

    // Gallery Exhibition Caption Strip below the real photo
    ctx.fillStyle = '#2b231d';
    ctx.font = '700 28px "Noto Serif SC", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 544);

    ctx.fillStyle = '#7c654d';
    ctx.font = '500 15px "Noto Sans SC", sans-serif';
    ctx.fillText(subtitle, 256, 578);

    // Subtle brass rule accent
    ctx.fillStyle = '#b9935a';
    ctx.fillRect(210, 598, 92, 2);
  };

  drawFrameBase();
  // Clean warm placeholder backdrop while local JPG decodes (<5ms)
  ctx.fillStyle = '#25211e';
  ctx.fillRect(30, 32, 452, 452);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  realPosterCache.set(key, tex);

  if (typeof window !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      drawFrameBase();
      // Center-crop cover fit into crisp 452x452 gallery photo window
      const size = Math.min(img.width, img.height);
      const sx = (img.width - size) / 2;
      const sy = (img.height - size) / 2;
      ctx.drawImage(img, sx, sy, size, size, 30, 32, 452, 452);
      tex.needsUpdate = true;
    };
    img.src = imagePath;
  }

  return tex;
}
