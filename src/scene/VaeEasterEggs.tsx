import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useNookStore } from '../store/useNookStore';
import { soundEngine } from '../utils/soundEngine';

/** Procedural Woven Knit Violet Scarf Texture with subtle lavender-gold "VAE" embroidered corner label */
function createPurpleScarfTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 256, 512);
  grad.addColorStop(0, '#c46bff');
  grad.addColorStop(0.5, '#a855f7');
  grad.addColorStop(1, '#9333ea');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Fine cozy vertical rib-knit texture + subtle horizontal wool heather (true plum/lavender purple!)
  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = x % 16 === 0 ? 'rgba(248,225,255,0.16)' : 'rgba(82,18,128,0.14)';
    ctx.fillRect(x, 0, 4, 512);
  }
  for (let y = 0; y < 512; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(245,215,255,0.09)' : 'rgba(78,16,120,0.08)';
    ctx.fillRect(0, y, 256, 2);
  }

  // Subtle woven cream-lavender accent stripe near hem + miniature "VAE" stitched patch
  ctx.fillStyle = 'rgba(245, 226, 255, 0.65)';
  ctx.fillRect(0, 428, 256, 10);
  ctx.fillRect(0, 446, 256, 4);

  ctx.fillStyle = '#faf5ff';
  ctx.fillRect(142, 376, 86, 36);
  ctx.strokeStyle = '#d8b4fe';
  ctx.lineWidth = 2;
  ctx.strokeRect(145, 379, 80, 30);
  ctx.fillStyle = '#6b21a8';
  ctx.font = '700 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('VAE', 185, 400);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Real Official Book Cover Texture Loader for Xu Song's 2013 book 《海上灵光》 (安徽美术出版社) */
function loadRealHaiShangLingGuangTexture(): THREE.Texture {
  const loader = new THREE.TextureLoader();
  const tex = loader.load('/posters/vae-haishanglingguang-book.png');
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Procedural Vintage Newspaper Print for 《青年晚报》 (2016) */
function createQingNianWanBaoTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#efe5d0';
  ctx.fillRect(0, 0, 512, 384);

  // Subtle paper fibers
  ctx.fillStyle = 'rgba(130, 102, 70, 0.08)';
  for (let i = 0; i < 60; i++) {
    ctx.fillRect((i * 53) % 512, (i * 37) % 384, 36, 2);
  }

  // Classic double header rule
  ctx.fillStyle = '#2b241e';
  ctx.fillRect(24, 22, 464, 4);
  ctx.fillRect(24, 96, 464, 2);
  ctx.fillRect(24, 102, 464, 4);

  ctx.font = '700 50px "Noto Serif SC", "Songti SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText('青 年 晚 报', 256, 76);

  ctx.font = '600 13px Georgia, serif';
  ctx.fillStyle = '#5c4b3b';
  ctx.fillText('YOUTH EVENING POST  ·  NO. 06  ·  VAE XU 2016  ·  PARIS EDITION', 256, 122);

  // Vintage sepia photo block on left + newspaper article columns on right
  ctx.fillStyle = '#3d352e';
  ctx.fillRect(28, 138, 198, 160);
  ctx.fillStyle = '#c9b79c';
  ctx.beginPath();
  ctx.arc(127, 200, 34, 0, Math.PI * 2);
  ctx.fill();
  // Mini fedora hat silhouette inside newspaper photo!
  ctx.fillStyle = '#241f1b';
  ctx.fillRect(88, 174, 78, 8);
  ctx.fillRect(102, 152, 50, 24);
  ctx.fillStyle = '#efe5d0';
  ctx.font = '600 14px "Noto Serif SC", sans-serif';
  ctx.fillText('雅俗共赏 · 最佳歌手', 127, 286);

  // Article headline + lines
  ctx.fillStyle = '#261f19';
  ctx.textAlign = 'left';
  ctx.font = '700 22px "Noto Serif SC", serif';
  ctx.fillText('摄影艺术与深夜晚报', 244, 162);

  ctx.fillStyle = '#5e5042';
  for (let row = 0; row < 10; row++) {
    const w = row % 4 === 3 ? 160 : 232;
    ctx.fillRect(244, 180 + row * 17, w, 5);
  }
  ctx.fillRect(28, 316, 456, 4);
  ctx.fillRect(28, 332, 390, 4);
  ctx.fillRect(28, 348, 420, 4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural Rice-Paper Ink Calligraphy Scroll for 《庐州月》 */
function createLuZhouYueScrollTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#f4ead2';
  ctx.fillRect(0, 0, 512, 256);

  // Warm brocade scroll top/bottom borders
  ctx.fillStyle = '#c8b288';
  ctx.fillRect(0, 0, 512, 18);
  ctx.fillRect(0, 238, 512, 18);

  // Pale ink-wash crescent moon & bridge silhouette
  ctx.fillStyle = 'rgba(60, 72, 86, 0.14)';
  ctx.beginPath();
  ctx.arc(82, 86, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4ead2';
  ctx.beginPath();
  ctx.arc(96, 80, 30, 0, Math.PI * 2);
  ctx.fill();

  // Elegant Ink Brush Calligraphy
  ctx.fillStyle = '#1f1c18';
  ctx.font = '700 54px "Kaiti SC", "STKaiti", "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText('庐 州 月', 284, 108);

  ctx.fillStyle = '#3d3730';
  ctx.font = '500 24px "Kaiti SC", "STKaiti", "Noto Serif SC", serif';
  ctx.fillText('月光把爱恋洒满了湖面 · 许嵩', 274, 168);

  // Traditional Vermilion Seal Stamp "嵩"
  ctx.fillStyle = '#b9382c';
  ctx.fillRect(422, 134, 42, 42);
  ctx.strokeStyle = '#f4ead2';
  ctx.lineWidth = 2;
  ctx.strokeRect(426, 138, 34, 34);
  ctx.fillStyle = '#f4ead2';
  ctx.font = '700 24px "Noto Serif SC", serif';
  ctx.fillText('嵩', 443, 164);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 1. WALL COAT PEG RAIL (West Solid Wall [-4.65, 1.62, -0.38]):
 *    - 紫色针织流苏围巾（嵩鼠应援紫，带“VAE”织标与柔和垂坠摇曳！）
 *    - 《青年晚报》复古黑色宽檐礼帽（带香槟金丝带帽徽！）
 */
const WallScarfAndFedoraRack: React.FC = () => {
  const selectSong = useNookStore((s) => s.selectSong);
  const [hoverScarf, setHoverScarf] = useState(false);
  const [hoverHat, setHoverHat] = useState(false);
  const [violetPulseUntil, setVioletPulseUntil] = useState(0);
  const scarfTailRef = useRef<THREE.Group>(null);
  const scarfTex = useMemo(() => createPurpleScarfTexture(), []);

  useEffect(() => () => scarfTex.dispose(), [scarfTex]);

  useFrame(({ clock }) => {
    if (scarfTailRef.current) {
      const t = clock.getElapsedTime();
      const boosted = Date.now() < violetPulseUntil ? 2.4 : 1.0;
      scarfTailRef.current.rotation.z = Math.sin(t * 1.6) * 0.025 * boosted;
      scarfTailRef.current.rotation.x = Math.cos(t * 1.2) * 0.015 * boosted;
    }
  });

  const isVioletGlowing = Date.now() < violetPulseUntil || hoverScarf;

  return (
    <group position={[-4.65, 1.60, -0.38]} rotation={[0, Math.PI / 2, 0]}>
      {/* Walnut Wall Coat-Peg Board with 3 Brushed Brass Pegs */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.74, 0.11, 0.036]} />
        <meshStandardMaterial color="#593a27" roughness={0.76} />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <boxGeometry args={[0.7, 0.075, 0.006]} />
        <meshStandardMaterial color="#6e4830" roughness={0.78} />
      </mesh>
      {[-0.22, 0.0, 0.22].map((px, i) => (
        <group key={i} position={[px, -0.005, 0.045]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.013, 0.016, 0.07, 10]} />
            <meshStandardMaterial color="#d4ad64" metalness={0.82} roughness={0.26} />
          </mesh>
          <mesh position={[0, 0.012, 0.035]}>
            <sphereGeometry args={[0.02, 10, 10]} />
            <meshStandardMaterial color="#e0be76" metalness={0.85} roughness={0.22} />
          </mesh>
        </group>
      ))}

      {/* ==================== 紫色针织长围巾（嵩鼠应援紫 · 挂在右侧黄铜挂钩）==================== */}
      <group
        position={[-0.22, -0.01, 0.08]}
        onClick={(e) => {
          if (e.delta > 6 || useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          soundEngine.playCdClickSfx();
          setVioletPulseUntil(Date.now() + 4500);
          selectSong('single-933793690', true); // 《素颜》
          useNookStore.getState().showInteractionToast('🧣 紫色应援针织围巾（VAE）· 正在点播《素颜》');
        }}
        onPointerOver={(e) => {
          if (useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          setHoverScarf(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHoverScarf(false);
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Cozy Folded Violet Wool Knot draped cleanly over the brass peg */}
        <mesh position={[0, 0.01, 0]} rotation={[0.15, 0, 0]} castShadow>
          <torusGeometry args={[0.048, 0.032, 10, 20]} />
          <meshStandardMaterial
            color="#ffffff"
            map={scarfTex}
            emissive="#a855f7"
            emissiveIntensity={isVioletGlowing ? 0.52 : 0.22}
            roughness={0.88}
          />
        </mesh>

        {/* Two Draped Knitted Violet Tails + Delicate Bottom Fringe Tassels! */}
        <group ref={scarfTailRef} position={[0, -0.02, 0.01]}>
          {/* Back Longer Tail */}
          <mesh position={[-0.032, -0.34, -0.012]} rotation={[0.04, 0.06, -0.045]} castShadow>
            <boxGeometry args={[0.135, 0.64, 0.026]} />
            <meshStandardMaterial
              color="#ffffff"
              map={scarfTex}
              emissive="#9333ea"
              emissiveIntensity={isVioletGlowing ? 0.48 : 0.20}
              roughness={0.9}
            />
          </mesh>
          {/* Front Shorter Tail showing the embroidered "VAE" tag */}
          <mesh position={[0.034, -0.27, 0.018]} rotation={[0.06, -0.08, 0.055]} castShadow>
            <boxGeometry args={[0.138, 0.50, 0.026]} />
            <meshStandardMaterial
              color="#ffffff"
              map={scarfTex}
              emissive="#a855f7"
              emissiveIntensity={isVioletGlowing ? 0.55 : 0.24}
              roughness={0.88}
            />
          </mesh>
          {/* Individual Soft Violet Fringe Tassels on Both Ends */}
          {[-0.048, -0.024, 0, 0.024, 0.048].map((fx, i) => (
            <group key={i}>
              <mesh position={[-0.048 + fx, -0.695, -0.008]} rotation={[0, 0, -0.04]}>
                <cylinderGeometry args={[0.006, 0.004, 0.075, 6]} />
                <meshStandardMaterial color="#d8b4fe" emissive="#a855f7" emissiveIntensity={0.14} roughness={0.88} />
              </mesh>
              <mesh position={[0.046 + fx, -0.555, 0.022]} rotation={[0, 0, 0.05]}>
                <cylinderGeometry args={[0.006, 0.004, 0.07, 6]} />
                <meshStandardMaterial color="#e9d5ff" emissive="#c084fc" emissiveIntensity={0.16} roughness={0.88} />
              </mesh>
            </group>
          ))}
        </group>

        {isVioletGlowing && (
          <pointLight position={[0, -0.22, 0.16]} color="#c084fc" intensity={1.8} distance={2.4} decay={2} />
        )}
      </group>

      {/* ==================== 《青年晚报》复古黑色宽檐礼帽（挂在左侧黄铜挂钩）==================== */}
      <group
        position={[0.20, -0.02, 0.11]}
        rotation={[1.18, -0.18, 0.22]}
        onClick={(e) => {
          if (e.delta > 6 || useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          soundEngine.playCdClickSfx();
          selectSong('qingnianwanbao-02-1126284501', true); // 《雅俗共赏》
          useNookStore.getState().showInteractionToast('🎩 《青年晚报》复古礼帽 · 正在点播《雅俗共赏》');
        }}
        onPointerOver={(e) => {
          if (useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          setHoverHat(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHoverHat(false);
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Classic Wide Gently Curved Black Felt Brim */}
        <mesh castShadow receiveShadow scale={[1.08, 1.0, 0.96]}>
          <cylinderGeometry args={[0.185, 0.195, 0.015, 28]} />
          <meshStandardMaterial
            color="#1c1d22"
            emissive={hoverHat ? '#a88246' : '#000000'}
            emissiveIntensity={hoverHat ? 0.22 : 0}
            roughness={0.86}
          />
        </mesh>
        {/* Subtle Rolled Outer Brim Lip */}
        <mesh position={[0, 0.004, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.08, 0.96, 1]}>
          <torusGeometry args={[0.186, 0.009, 8, 28]} />
          <meshStandardMaterial color="#17181c" roughness={0.88} />
        </mesh>
        {/* Tapered Fedora Crown */}
        <mesh position={[0, 0.068, 0]} castShadow scale={[1.04, 1.0, 0.92]}>
          <cylinderGeometry args={[0.095, 0.118, 0.125, 24]} />
          <meshStandardMaterial
            color="#222329"
            emissive={hoverHat ? '#a88246' : '#000000'}
            emissiveIntensity={hoverHat ? 0.2 : 0}
            roughness={0.84}
          />
        </mesh>
        {/* Iconic Fedora Top Center Pinch Indent */}
        <mesh position={[0, 0.128, 0]} scale={[1.04, 0.4, 0.92]}>
          <torusGeometry args={[0.072, 0.022, 8, 22]} />
          <meshStandardMaterial color="#1e1f24" roughness={0.85} />
        </mesh>
        {/* Champagne-Gold Satin Grosgrain Hat Ribbon + Side Bow! */}
        <mesh position={[0, 0.024, 0]} scale={[1.05, 1.0, 0.93]}>
          <cylinderGeometry args={[0.116, 0.120, 0.028, 24]} />
          <meshStandardMaterial color="#c9a362" metalness={0.35} roughness={0.45} />
        </mesh>
        <mesh position={[0.12, 0.024, 0.02]} rotation={[0, 0.2, 0]}>
          <boxGeometry args={[0.018, 0.032, 0.048]} />
          <meshStandardMaterial color="#d8b46e" roughness={0.45} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * 2. CENTRAL ISLAND TABLE VIGNETTE ([-1.15, 0.32, -0.35], tabletop local y = 0.76 -> world y = 1.08):
 *    - 《海上灵光》精装希腊摄影散文集（点击直接翻阅档案馆《海上灵光》全文！）
 *    - 《摄影艺术》复古银黑旁轴胶片相机（带镜片反光、皮背带、点击快门微闪并点播《摄影艺术》！）
 */
const CentralTableBooksAndCamera: React.FC = () => {
  const openArticle = useNookStore((s) => s.openArticle);
  const selectSong = useNookStore((s) => s.selectSong);
  const [hoverBook, setHoverBook] = useState(false);
  const [hoverCam, setHoverCam] = useState(false);
  const [flashUntil, setFlashUntil] = useState(0);

  const bookTex = useMemo(() => loadRealHaiShangLingGuangTexture(), []);
  useEffect(() => () => bookTex.dispose(), [bookTex]);

  const isFlashing = Date.now() < flashUntil;

  return (
    <group position={[-1.15, 0.32, -0.35]}>
      {/* ==================== 《海上灵光》精装摄影散文集（官方实拍原版封面 · 木桌 C 位！）==================== */}
      <group
        position={[-0.04, 0.762, 0.16]}
        rotation={[0, Math.PI / 2 - 0.16, 0]}
        onClick={(e) => {
          if (e.delta > 6 || useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          soundEngine.playCdClickSfx();
          openArticle('haishanglingguang-book');
          useNookStore.getState().showInteractionToast('📘 已打开《海上灵光》许嵩希腊随笔集');
        }}
        onPointerOver={(e) => {
          if (useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          setHoverBook(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHoverBook(false);
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Sleek Monochrome Black Hardcover Binding & Spine matching the real 2013 edition */}
        <mesh position={[0, 0.024, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.295, 0.044, 0.385]} />
          <meshStandardMaterial color="#16181e" roughness={0.55} />
        </mesh>
        {/* Cream Paper Page Block visible cleanly on 3 edges */}
        <mesh position={[0.008, 0.024, 0]}>
          <boxGeometry args={[0.282, 0.036, 0.368]} />
          <meshStandardMaterial color="#f5efe2" roughness={0.9} />
        </mesh>
        {/* Real Official 2013 《海上灵光》 Cover Photo Jacket */}
        <mesh position={[0, 0.047, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.288, 0.378]} />
          <meshStandardMaterial
            map={bookTex}
            emissiveMap={bookTex}
            emissive="#e0f2fe"
            emissiveIntensity={hoverBook ? 0.38 : 0.12}
            roughness={0.4}
          />
        </mesh>
        {/* Cerulean-Blue Silk Bookmark Ribbon echoing the handwritten blue cover calligraphy */}
        <mesh position={[0.055, 0.012, 0.22]} rotation={[0, 0.14, 0]}>
          <boxGeometry args={[0.018, 0.004, 0.075]} />
          <meshStandardMaterial color="#38bdf8" roughness={0.75} />
        </mesh>
      </group>

      {/* ==================== 《摄影艺术》复古银黑旁轴胶片相机（莱卡经典造型！）==================== */}
      <group
        position={[0.22, 0.762, -0.22]}
        rotation={[0, 1.15, 0]}
        onClick={(e) => {
          if (e.delta > 6 || useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          soundEngine.playCdClickSfx();
          setFlashUntil(Date.now() + 260);
          selectSong('qingnianwanbao-05-1126284504', true); // 《摄影艺术》
          useNookStore.getState().showInteractionToast('📷 复古旁轴胶片相机 · 正在播放《摄影艺术》');
        }}
        onPointerOver={(e) => {
          if (useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          setHoverCam(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHoverCam(false);
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Brushed Satin-Silver Bottom Baseplate */}
        <mesh position={[0, 0.012, 0]} castShadow>
          <boxGeometry args={[0.215, 0.022, 0.088]} />
          <meshStandardMaterial color="#d8dee8" metalness={0.82} roughness={0.24} />
        </mesh>
        {/* Matte-Black Textured Leatherette Main Camera Body */}
        <mesh position={[0, 0.064, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.21, 0.084, 0.084]} />
          <meshStandardMaterial color="#1d2026" roughness={0.82} metalness={0.12} />
        </mesh>
        {/* Brushed Satin-Silver Top Deck */}
        <mesh position={[0, 0.118, 0]} castShadow>
          <boxGeometry args={[0.215, 0.028, 0.088]} />
          <meshStandardMaterial color="#dce2ec" metalness={0.84} roughness={0.22} />
        </mesh>
        {/* Optical Rangefinder Viewfinder Windows on Front Top Deck */}
        <mesh position={[0.056, 0.118, 0.046]}>
          <boxGeometry args={[0.036, 0.018, 0.006]} />
          <meshPhysicalMaterial color="#93c5fd" roughness={0.08} metalness={0.3} clearcoat={1} />
        </mesh>
        <mesh position={[0.006, 0.118, 0.046]}>
          <boxGeometry args={[0.018, 0.014, 0.006]} />
          <meshPhysicalMaterial color="#fde68a" roughness={0.08} metalness={0.25} clearcoat={1} />
        </mesh>
        {/* Classic Red Dot Brand Emblem */}
        <mesh position={[-0.068, 0.118, 0.046]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.004, 12]} />
          <meshStandardMaterial color="#d93b3b" roughness={0.3} />
        </mesh>
        {/* Top Brass Shutter Button, Speed Dial, Hot-Shoe & Film Rewind Crank */}
        <mesh position={[-0.072, 0.142, 0.008]}>
          <cylinderGeometry args={[0.012, 0.014, 0.022, 12]} />
          <meshStandardMaterial color="#e0bc72" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[-0.035, 0.138, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.014, 14]} />
          <meshStandardMaterial color="#2a2f3a" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0.012, 0.136, 0]}>
          <boxGeometry args={[0.032, 0.009, 0.032]} />
          <meshStandardMaterial color="#cfd7e3" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[0.078, 0.14, 0]}>
          <cylinderGeometry args={[0.016, 0.016, 0.016, 12]} />
          <meshStandardMaterial color="#d4dce6" metalness={0.85} roughness={0.22} />
        </mesh>

        {/* Multi-Ring Stepped 35mm Prime Lens Barrel + Sapphire-Coated Glass Front Element */}
        <group position={[-0.008, 0.062, 0.068]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.048, 0.052, 0.042, 24]} />
            <meshStandardMaterial color="#c8d1dc" metalness={0.82} roughness={0.24} />
          </mesh>
          <mesh position={[0, 0.032, 0]} castShadow>
            <cylinderGeometry args={[0.044, 0.046, 0.034, 24]} />
            <meshStandardMaterial color="#1f232b" roughness={0.45} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.052, 0]}>
            <cylinderGeometry args={[0.041, 0.043, 0.012, 24]} />
            <meshStandardMaterial color="#d8e0eb" metalness={0.86} roughness={0.2} />
          </mesh>
          {/* Glossy Multi-Coated Glass Optical Lens */}
          <mesh position={[0, 0.056, 0]}>
            <cylinderGeometry args={[0.034, 0.034, 0.006, 22]} />
            <meshPhysicalMaterial
              color="#1e3a5f"
              emissive={isFlashing ? '#ffffff' : hoverCam ? '#38bdf8' : '#0f172a'}
              emissiveIntensity={isFlashing ? 4.0 : hoverCam ? 0.65 : 0.15}
              roughness={0.04}
              metalness={0.25}
              clearcoat={1}
            />
          </mesh>
        </group>

        {/* Warm Tan Leather Strap Curving Gracefully onto the Wooden Table */}
        <mesh position={[0.13, 0.012, -0.05]} rotation={[Math.PI / 2, 0, 0.4]}>
          <torusGeometry args={[0.062, 0.008, 8, 22, Math.PI * 1.35]} />
          <meshStandardMaterial color="#8c5432" roughness={0.82} />
        </mesh>

        {isFlashing && (
          <pointLight position={[0, 0.12, 0.18]} color="#fff9eb" intensity={8} distance={3.5} decay={2} />
        )}
      </group>
    </group>
  );
};

/**
 * 3. WINDOW READING TABLES VIGNETTES:
 *    - West Window Table ([-1.45, 0.32, 2.55]): 《玫瑰花的葬礼》玻璃钟罩永生暗红玫瑰
 *    - East Window Table ([+0.85, 0.32, 2.55]): 折叠复古《青年晚报》报纸
 */
const WindowTableEasterEggs: React.FC = () => {
  const selectSong = useNookStore((s) => s.selectSong);
  const [hoverRose, setHoverRose] = useState(false);
  const [hoverPaper, setHoverPaper] = useState(false);
  const paperTex = useMemo(() => createQingNianWanBaoTexture(), []);

  useEffect(() => () => paperTex.dispose(), [paperTex]);

  return (
    <group position={[0, 0.32, 0]}>
      {/* ==================== 《玫瑰花的葬礼》玻璃钟罩永生红玫瑰（西侧窗边咖啡桌）==================== */}
      <group
        position={[-1.43, 0.728, 2.81]}
        onClick={(e) => {
          if (e.delta > 6 || useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          soundEngine.playCdClickSfx();
          selectSong('single-meiguihuadezangli', true); // 《玫瑰花的葬礼》
          useNookStore.getState().showInteractionToast('🌹 永生玫瑰玻璃罩 · 正在点播《玫瑰花的葬礼》');
        }}
        onPointerOver={(e) => {
          if (useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          setHoverRose(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHoverRose(false);
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Turned Walnut Pedestal Base */}
        <mesh position={[0, 0.012, 0]} castShadow>
          <cylinderGeometry args={[0.088, 0.095, 0.024, 20]} />
          <meshStandardMaterial color="#4a3020" roughness={0.72} />
        </mesh>
        {/* Emerald Stem & Two Tiny Leaves */}
        <mesh position={[0, 0.085, 0]}>
          <cylinderGeometry args={[0.005, 0.006, 0.13, 8]} />
          <meshStandardMaterial color="#2f6644" roughness={0.7} />
        </mesh>
        <mesh position={[-0.024, 0.075, 0.005]} rotation={[0.2, 0, 0.65]} scale={[1.3, 0.5, 0.7]}>
          <sphereGeometry args={[0.018, 8, 8]} />
          <meshStandardMaterial color="#3c7d53" roughness={0.75} />
        </mesh>
        <mesh position={[0.022, 0.095, -0.004]} rotation={[-0.1, 0, -0.6]} scale={[1.2, 0.48, 0.7]}>
          <sphereGeometry args={[0.016, 8, 8]} />
          <meshStandardMaterial color="#3c7d53" roughness={0.75} />
        </mesh>
        {/* Layered Velvet Crimson Rosebud */}
        <mesh position={[0, 0.158, 0]}>
          <dodecahedronGeometry args={[0.032, 1]} />
          <meshStandardMaterial
            color="#b91c3a"
            emissive="#e11d48"
            emissiveIntensity={hoverRose ? 0.65 : 0.18}
            roughness={0.55}
          />
        </mesh>
        <mesh position={[0, 0.168, 0]}>
          <sphereGeometry args={[0.02, 10, 10]} />
          <meshStandardMaterial color="#e11d48" roughness={0.5} />
        </mesh>
        {/* Two Fallen Crimson Petals resting on wooden base */}
        <mesh position={[0.034, 0.026, 0.02]} rotation={[0, 0.5, 0.12]} scale={[1.4, 0.25, 0.9]}>
          <sphereGeometry args={[0.012, 6, 6]} />
          <meshStandardMaterial color="#be123c" roughness={0.6} />
        </mesh>
        <mesh position={[-0.03, 0.026, 0.028]} rotation={[0, -0.7, -0.1]} scale={[1.3, 0.25, 0.85]}>
          <sphereGeometry args={[0.011, 6, 6]} />
          <meshStandardMaterial color="#9f1239" roughness={0.6} />
        </mesh>
        {/* Clear Reflective Glass Cloche Dome */}
        <mesh position={[0, 0.105, 0]}>
          <cylinderGeometry args={[0.076, 0.076, 0.165, 22, 1, true]} />
          <meshPhysicalMaterial
            color="#fff5f7"
            transparent
            opacity={0.28}
            roughness={0.04}
            clearcoat={1}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, 0.188, 0]}>
          <sphereGeometry args={[0.076, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshPhysicalMaterial
            color="#fff5f7"
            transparent
            opacity={0.32}
            roughness={0.04}
            clearcoat={1}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* ==================== 折叠复古《青年晚报》报纸（东侧窗边咖啡桌）==================== */}
      <group
        position={[0.68, 0.732, 2.74]}
        rotation={[0, 0.34, 0]}
        onClick={(e) => {
          if (e.delta > 6 || useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          soundEngine.playCdClickSfx();
          selectSong('qingnianwanbao-03-1126284502', true); // 《最佳歌手》
          useNookStore.getState().showInteractionToast('🗞️ 复古《青年晚报》特刊 · 正在点播《最佳歌手》');
        }}
        onPointerOver={(e) => {
          if (useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          setHoverPaper(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHoverPaper(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh position={[0, 0.008, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.31, 0.014, 0.23]} />
          <meshStandardMaterial color="#e8dec8" roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.30, 0.222]} />
          <meshStandardMaterial
            map={paperTex}
            emissiveMap={paperTex}
            emissive="#ffe7ba"
            emissiveIntensity={hoverPaper ? 0.38 : 0.06}
            roughness={0.86}
          />
        </mesh>
      </group>
    </group>
  );
};

/**
 * 4. FLOOR 2 LOFT EASTER EGGS (y = 3.37):
 *    - West Tea Table ([-2.95, 3.37, -1.91]): 《庐州月》宣纸毛笔字手卷 + 墨砚毛笔
 *    - East Astronomy Desk ([+3.25, 3.37, -1.91]): 紫色 VAE 应援荧光棒 + 复古卡带随身听
 */
const LoftVaeEasterEggs: React.FC = () => {
  const selectSong = useNookStore((s) => s.selectSong);
  const [hoverScroll, setHoverScroll] = useState(false);
  const [hoverStick, setHoverStick] = useState(false);
  const scrollTex = useMemo(() => createLuZhouYueScrollTexture(), []);

  useEffect(() => () => scrollTex.dispose(), [scrollTex]);

  return (
    <group position={[0, 3.37, -3.76]}>
      {/* ==================== 《庐州月》宣纸手卷 + 端砚毛笔（二楼西侧茶桌）==================== */}
      <group
        position={[-2.61, 0.312, 2.07]}
        onClick={(e) => {
          if (e.delta > 6 || useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          soundEngine.playCdClickSfx();
          selectSong('xunwuqishi-04-1071376655', true); // 《庐州月》
          useNookStore.getState().showInteractionToast('🖌️ 《庐州月》宣纸墨宝手卷 · 正在点播《庐州月》');
        }}
        onPointerOver={(e) => {
          if (useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          setHoverScroll(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHoverScroll(false);
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Unrolled Rice-Paper Scroll */}
        <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.42, 0.18]} />
          <meshStandardMaterial
            map={scrollTex}
            emissiveMap={scrollTex}
            emissive="#ffe8ba"
            emissiveIntensity={hoverScroll ? 0.35 : 0.06}
            roughness={0.9}
          />
        </mesh>
        {/* Left & Right Wooden Scroll Rollers */}
        {[-0.22, 0.22].map((rx) => (
          <mesh key={rx} position={[rx, 0.014, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.014, 0.014, 0.2, 12]} />
            <meshStandardMaterial color="#593a27" roughness={0.72} />
          </mesh>
        ))}
        {/* Tiny Inkstone & Calligraphy Brush beside Scroll */}
        <mesh position={[0.34, 0.012, 0.0]} castShadow>
          <boxGeometry args={[0.065, 0.018, 0.095]} />
          <meshStandardMaterial color="#27292e" roughness={0.5} />
        </mesh>
        <mesh position={[0.42, 0.02, 0.01]} rotation={[0, 0.22, Math.PI / 2]}>
          <cylinderGeometry args={[0.006, 0.008, 0.14, 8]} />
          <meshStandardMaterial color="#a67c52" roughness={0.7} />
        </mesh>
      </group>

      {/* ==================== 紫色 VAE 应援荧光棒 + 复古卡带随身听（二楼东侧《时间简史》书桌）==================== */}
      <group
        position={[3.25, 0.456, 1.42]}
        rotation={[0, -Math.PI / 2, 0]}
        onClick={(e) => {
          if (e.delta > 6 || useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          soundEngine.playCdClickSfx();
          selectSong('huxizhiye-01-1567365067', true); // 《乌鸦》
          useNookStore.getState().showInteractionToast('💜 紫色应援棒 & 复古卡带机 · 正在点播《乌鸦》');
        }}
        onPointerOver={(e) => {
          if (useNookStore.getState().viewSpace === 'outdoor') return;
          e.stopPropagation();
          setHoverStick(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHoverStick(false);
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Glowing Violet Fan Lightstick (紫色应援荧光棒) */}
        <group position={[-0.08, 0.022, 0.06]} rotation={[0, 0.35, Math.PI / 2]}>
          {/* Matte White Handle */}
          <mesh position={[0, -0.07, 0]} castShadow>
            <cylinderGeometry args={[0.015, 0.017, 0.11, 14]} />
            <meshStandardMaterial color="#f5f3ff" roughness={0.42} />
          </mesh>
          {/* Glowing Lavender-Violet Translucent Tube */}
          <mesh position={[0, 0.075, 0]}>
            <cylinderGeometry args={[0.018, 0.016, 0.18, 16]} />
            <meshStandardMaterial
              color="#c084fc"
              emissive="#a855f7"
              emissiveIntensity={hoverStick ? 2.4 : 1.35}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, 0.168, 0]}>
            <sphereGeometry args={[0.018, 12, 12]} />
            <meshStandardMaterial
              color="#e9d5ff"
              emissive="#c084fc"
              emissiveIntensity={hoverStick ? 2.4 : 1.35}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Miniature Retro Silver-Violet Cassette Walkman */}
        <group position={[0.14, 0.02, -0.04]} rotation={[0, -0.25, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.15, 0.036, 0.105]} />
            <meshStandardMaterial color="#3c4f76" metalness={0.55} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.019, 0]}>
            <boxGeometry args={[0.105, 0.004, 0.062]} />
            <meshStandardMaterial color="#181e2c" roughness={0.25} />
          </mesh>
          {[-0.024, 0.024].map((sx) => (
            <mesh key={sx} position={[sx, 0.022, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 0.004, 12]} />
              <meshStandardMaterial color="#d8b4fe" emissive="#a855f7" emissiveIntensity={0.5} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
};

export const VaeEasterEggs: React.FC = () => {
  return (
    <group>
      <WallScarfAndFedoraRack />
      <CentralTableBooksAndCamera />
      <WindowTableEasterEggs />
      <LoftVaeEasterEggs />
    </group>
  );
};
