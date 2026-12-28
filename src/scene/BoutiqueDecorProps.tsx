import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

/** Creates a cozy woven-linen cushion front print framing a real Xu Song photograph */
function createXuSongPillowTexture(
  imagePath: string,
  fabricColor: string,
  accentColor: string,
  caption: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const drawBase = (img?: HTMLImageElement) => {
    // 1. Cozy Woven Linen Fabric Base
    ctx.fillStyle = fabricColor;
    ctx.fillRect(0, 0, 512, 512);

    // Fine cross-hatch woven textile threads
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    for (let x = 0; x < 512; x += 6) ctx.fillRect(x, 0, 2, 512);
    ctx.fillStyle = 'rgba(60, 40, 24, 0.055)';
    for (let y = 0; y < 512; y += 6) ctx.fillRect(0, y, 512, 2);

    // Inner stitched embroidery border
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 7]);
    ctx.strokeRect(24, 24, 464, 464);
    ctx.setLineDash([]);

    // Cream Polaroid-style photo inset mat
    ctx.fillStyle = '#fbf5e8';
    ctx.fillRect(54, 48, 404, 412);
    ctx.strokeStyle = 'rgba(92, 66, 42, 0.28)';
    ctx.lineWidth = 3;
    ctx.strokeRect(54, 48, 404, 412);

    // Real Xu Song portrait photograph cropped nicely (cover-fit!)
    const px = 70;
    const py = 64;
    const pw = 372;
    const ph = 336;
    if (img && img.complete && img.naturalWidth > 0) {
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const scale = Math.max(pw / iw, ph / ih);
      const sw = pw / scale;
      const sh = ph / scale;
      const sx = (iw - sw) * 0.5;
      const sy = Math.max(0, (ih - sh) * 0.25); // Keep head/face well framed
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();
      ctx.drawImage(img, sx, sy, sw, sh, px, py, pw, ph);
      // Warm soft fabric print integration tint
      ctx.fillStyle = 'rgba(255, 244, 224, 0.07)';
      ctx.fillRect(px, py, pw, ph);
      ctx.restore();
    } else {
      ctx.fillStyle = '#3d4c5c';
      ctx.fillRect(px, py, pw, ph);
    }

    // Subtle vintage gallery typography below photo
    ctx.fillStyle = '#4a3525';
    ctx.font = '700 22px "Noto Serif SC", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(caption, 256, 434);

    // Tiny woven "VAE" tag on bottom-right corner
    ctx.fillStyle = accentColor;
    ctx.fillRect(390, 414, 54, 26);
    ctx.fillStyle = '#fff9eb';
    ctx.font = '700 14px Georgia, serif';
    ctx.fillText('VAE', 417, 432);
  };

  drawBase();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    drawBase(img);
    tex.needsUpdate = true;
  };
  img.src = imagePath;

  return tex;
}

/**
 * Plump Sculpted Xu Song Photo Throw Pillow — rests cleanly ON TOP of the sofa seat
 * and IN FRONT OF the backrest with ZERO geometry clipping or embedding!
 */
export const XuSongPhotoPillow: React.FC<{
  imagePath: string;
  fabricColor: string;
  accentColor: string;
  caption: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  size?: number;
}> = ({
  imagePath,
  fabricColor,
  accentColor,
  caption,
  position,
  rotation = [-0.16, 0, 0],
  size = 0.34,
}) => {
  const tex = useMemo(
    () => createXuSongPillowTexture(imagePath, fabricColor, accentColor, caption),
    [imagePath, fabricColor, accentColor, caption]
  );

  // Softly puffed rounded-square cushion geometry (plump pillow silhouette!)
  const cushionGeo = useMemo(() => {
    const geo = new THREE.BoxGeometry(size, size, 0.115, 10, 10, 4);
    const pos = geo.attributes.position;
    const half = size * 0.5;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const nx = x / half;
      const ny = y / half;
      // Smooth cushion puffiness: thickest in center, tapered & pinched neatly toward seams!
      const puff = Math.max(0.28, Math.cos(nx * Math.PI * 0.44) * Math.cos(ny * Math.PI * 0.44));
      // Slight rounded corners
      const cornerPinch = 1 - 0.06 * (nx * nx * ny * ny);
      pos.setXYZ(i, x * cornerPinch, y * cornerPinch, z * (0.45 + puff * 0.85));
    }
    geo.computeVertexNormals();
    return geo;
  }, [size]);

  useEffect(() => {
    return () => {
      tex.dispose();
      cushionGeo.dispose();
    };
  }, [tex, cushionGeo]);

  // 6 material faces for BoxGeometry: +X, -X, +Y, -Y, +Z (front Xu Song photo!), -Z (woven linen back)
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={cushionGeo} castShadow receiveShadow>
        <meshStandardMaterial attach="material-0" color={fabricColor} roughness={0.9} />
        <meshStandardMaterial attach="material-1" color={fabricColor} roughness={0.9} />
        <meshStandardMaterial attach="material-2" color={fabricColor} roughness={0.9} />
        <meshStandardMaterial attach="material-3" color={fabricColor} roughness={0.9} />
        <meshStandardMaterial
          attach="material-4"
          map={tex}
          emissiveMap={tex}
          emissive="#fff3d8"
          emissiveIntensity={0.07}
          roughness={0.84}
        />
        <meshStandardMaterial attach="material-5" color={fabricColor} roughness={0.92} />
      </mesh>
    </group>
  );
};

/** Procedural Uniform-Tone Yixing Zisha Clay Texture (宜兴同窑同料原矿紫泥：全套均匀一致的温润紫泥底色 + 细腻天然矿砂颗粒) */
function createZishaClayTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Strictly uniform clay tone top-to-bottom so every piece (pot, lid, pitcher, cups, caddy) matches identically!
  ctx.fillStyle = '#7a3f30';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle hand-burnished horizontal micro-bands
  for (let y = 0; y < 256; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255, 224, 196, 0.025)' : 'rgba(32, 12, 8, 0.025)';
    ctx.fillRect(0, y, 256, 1.5);
  }

  // Uniform fine Zisha mineral sand flecks (铁质黑点 + 细金砂颗粒)
  for (let i = 0; i < 620; i++) {
    const x = (i * 97 + (i % 13) * 19) % 256;
    const y = (i * 53 + (i % 17) * 11) % 256;
    const r = i % 5 === 0 ? 1.3 : 0.85;
    ctx.fillStyle =
      i % 7 === 0
        ? 'rgba(222, 178, 124, 0.24)'
        : i % 3 === 0
          ? 'rgba(42, 18, 12, 0.28)'
          : 'rgba(156, 88, 62, 0.20)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Exquisite Handcrafted Chinese Gongfu Zisha Teapot & Tea Set (宜兴原矿紫砂壶功夫茶具)
 * Designed for the Floor 2 《庐州月》 tea table (clear of the scroll at local z = +0.22!):
 * - Carved Walnut & Slotted Bamboo Dry-Brew Tea Tray (干泡茶盘)
 * - Sculpted Classic Xi-Shi / Fang-Gu Yixing Zisha Clay Teapot (原矿紫泥紫砂壶：一弯流、圆耳把、珠钮截盖)
 * - Sculpted Waisted Glass Fairness Pitcher (公道杯 / 茶海) with warm amber oolong tea
 * - 3 Delicate Flared White-Porcelain Tasting Cups (品茗杯) on Rosewood Coasters (茶托)
 * - Matching Zisha Clay Tea Caddy (紫砂茶叶罐) + Bamboo Tea Scoop (茶则) + Gentle Rising Steam
 */
export const GongfuTeaSet: React.FC<{
  position?: [number, number, number];
}> = ({ position = [-0.04, 0.308, -0.10] }) => {
  const steamRef = useRef<THREE.Group>(null);
  const zishaTex = useMemo(() => createZishaClayTexture(), []);
  // Single shared Yixing Zisha clay material instance so EVERY piece in the set matches 100% identically!
  const zishaMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: zishaTex,
        color: '#bd6f56',
        roughness: 0.42,
        metalness: 0.04,
        clearcoat: 0.22,
        clearcoatRoughness: 0.5,
        side: THREE.DoubleSide,
      }),
    [zishaTex]
  );

  const geos = useMemo(() => {
    // 1. Classic Yixing Zisha Teapot Belly (经典仿古/西施一手紫砂壶，严格自底向上闭合防镂空!)
    const potPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.046, 0.0),
      new THREE.Vector2(0.050, 0.006),
      new THREE.Vector2(0.072, 0.022),
      new THREE.Vector2(0.080, 0.044),
      new THREE.Vector2(0.077, 0.066),
      new THREE.Vector2(0.060, 0.084),
      new THREE.Vector2(0.043, 0.092),
      new THREE.Vector2(0.046, 0.097),
      new THREE.Vector2(0.036, 0.097),
      new THREE.Vector2(0.0, 0.094), // Solid inner seal so teapot NEVER looks hollow/see-through!
    ];
    const teapotBody = new THREE.LatheGeometry(potPts, 32);

    // Classic Domed Zisha Lid + Traditional Round Clay Bead Knob (严格 BOTTOM -> TOP 外法线方向，实体盖绝不透明镂空!)
    const lidPts = [
      new THREE.Vector2(0.045, 0.0),
      new THREE.Vector2(0.045, 0.005),
      new THREE.Vector2(0.038, 0.012),
      new THREE.Vector2(0.024, 0.018),
      new THREE.Vector2(0.008, 0.021),
      new THREE.Vector2(0.007, 0.025),
      new THREE.Vector2(0.0135, 0.031),
      new THREE.Vector2(0.012, 0.038),
      new THREE.Vector2(0.006, 0.042),
      new THREE.Vector2(0.0, 0.043),
    ];
    const teapotLid = new THREE.LatheGeometry(lidPts, 28);

    // Classic Yixing Curved One-Bend Spout (紫砂一弯流)
    const spoutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.068, 0.036, 0),
      new THREE.Vector3(0.098, 0.050, 0),
      new THREE.Vector3(0.112, 0.074, 0),
      new THREE.Vector3(0.124, 0.091, 0),
    ]);
    const teapotSpout = new THREE.TubeGeometry(spoutCurve, 18, 0.011, 12, false);

    // Classic Rounded Zisha Ear Loop Handle (紫砂圆耳壶把)
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.059, 0.082, 0),
      new THREE.Vector3(-0.108, 0.086, 0),
      new THREE.Vector3(-0.116, 0.052, 0),
      new THREE.Vector3(-0.095, 0.029, 0),
      new THREE.Vector3(-0.069, 0.027, 0),
    ]);
    const teapotHandle = new THREE.TubeGeometry(handleCurve, 20, 0.0092, 12, false);

    // 2. Classic Yixing Zisha Tasting Cup (紫砂品茗杯：温润微敛口圆腹)
    const cupPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.018, 0.0),
      new THREE.Vector2(0.020, 0.006),
      new THREE.Vector2(0.029, 0.018),
      new THREE.Vector2(0.032, 0.033),
      new THREE.Vector2(0.034, 0.044),
      new THREE.Vector2(0.030, 0.044),
      new THREE.Vector2(0.025, 0.022),
      new THREE.Vector2(0.0, 0.012),
    ];
    const tastingCup = new THREE.LatheGeometry(cupPts, 24);

    // 3. Matching Yixing Zisha Fairness Pitcher (配套紫砂公道杯 / 茶海)
    const pitcherPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.027, 0.0),
      new THREE.Vector2(0.040, 0.016),
      new THREE.Vector2(0.043, 0.038),
      new THREE.Vector2(0.035, 0.058),
      new THREE.Vector2(0.040, 0.074),
      new THREE.Vector2(0.036, 0.074),
      new THREE.Vector2(0.030, 0.054),
      new THREE.Vector2(0.035, 0.020),
      new THREE.Vector2(0.0, 0.012),
    ];
    const fairnessPitcher = new THREE.LatheGeometry(pitcherPts, 24);
    const pitcherHandleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.034, 0.062, 0),
      new THREE.Vector3(-0.058, 0.058, 0),
      new THREE.Vector3(-0.060, 0.033, 0),
      new THREE.Vector3(-0.039, 0.022, 0),
    ]);
    const pitcherHandle = new THREE.TubeGeometry(pitcherHandleCurve, 14, 0.0062, 10, false);

    // 4. Celadon Tea Caddy (茶叶罐)
    const caddyPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.028, 0.0),
      new THREE.Vector2(0.038, 0.022),
      new THREE.Vector2(0.038, 0.062),
      new THREE.Vector2(0.026, 0.078),
      new THREE.Vector2(0.026, 0.086),
      new THREE.Vector2(0.0, 0.088),
    ];
    const teaCaddy = new THREE.LatheGeometry(caddyPts, 20);

    return {
      teapotBody,
      teapotLid,
      teapotSpout,
      teapotHandle,
      tastingCup,
      fairnessPitcher,
      pitcherHandle,
      teaCaddy,
    };
  }, []);

  useEffect(() => {
    return () => {
      zishaMat.dispose();
      zishaTex.dispose();
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [geos, zishaMat, zishaTex]);

  useFrame(({ clock }) => {
    if (!steamRef.current) return;
    const t = clock.getElapsedTime();
    steamRef.current.children.forEach((child, i) => {
      const cyc = (t * 0.42 + i * 0.25) % 1;
      child.position.set(
        Math.sin(t * 1.4 + i * 1.6) * 0.024,
        cyc * 0.24,
        Math.cos(t * 1.2 + i) * 0.018
      );
      const sc = 0.008 + cyc * 0.015;
      child.scale.setScalar(sc);
      const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
      mat.opacity = Math.sin(cyc * Math.PI) * 0.14;
    });
  });

  // Three refined tasting cups arranged gracefully on the right half of the tea tray
  const cupSpots: [number, number][] = [
    [0.14, 0.06],
    [0.23, 0.015],
    [0.16, -0.055],
  ];

  return (
    <group position={position}>
      {/* ==================== CARVED WALNUT & SLOTTED BAMBOO GONGFU TEA TRAY ==================== */}
      <mesh position={[0, 0.012, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.62, 0.024, 0.30]} />
        <meshStandardMaterial color="#4a2e1d" roughness={0.65} />
      </mesh>
      {/* Recessed Dark-Slate Drainage Reservoir */}
      <mesh position={[0, 0.025, 0]} receiveShadow>
        <boxGeometry args={[0.56, 0.004, 0.24]} />
        <meshStandardMaterial color="#272c32" roughness={0.78} />
      </mesh>
      {/* Warm Bamboo Slats across Tray */}
      {Array.from({ length: 11 }, (_, i) => (
        <mesh key={i} position={[-0.25 + i * 0.05, 0.029, 0]} receiveShadow>
          <boxGeometry args={[0.032, 0.006, 0.232]} />
          <meshStandardMaterial color="#c8a26d" roughness={0.62} />
        </mesh>
      ))}
      {/* Brass Corner Inlay Accents on Tea Tray */}
      {[
        [-0.295, -0.135],
        [0.295, -0.135],
        [-0.295, 0.135],
        [0.295, 0.135],
      ].map(([cx, cz], idx) => (
        <mesh key={idx} position={[cx, 0.025, cz]}>
          <boxGeometry args={[0.022, 0.004, 0.022]} />
          <meshStandardMaterial color="#d4ad64" metalness={0.82} roughness={0.28} />
        </mesh>
      ))}

      {/* ==================== HANDCRAFTED YIXING ZISHA CLAY TEAPOT (宜兴同窑紫砂一手壶，实体有盖不镂空!) ==================== */}
      <group position={[-0.135, 0.032, 0.012]} rotation={[0, -0.32, 0]} scale={0.80}>
        <mesh geometry={geos.teapotBody} material={zishaMat} castShadow receiveShadow />
        <mesh geometry={geos.teapotSpout} material={zishaMat} castShadow />
        {/* Solid dark inner spout bore cap */}
        <mesh position={[0.124, 0.091, 0]} rotation={[0, 0, -0.7]}>
          <cylinderGeometry args={[0.007, 0.007, 0.004, 12]} />
          <meshStandardMaterial color="#3b1b13" roughness={0.85} />
        </mesh>
        <mesh geometry={geos.teapotHandle} material={zishaMat} castShadow />
        {/* Subtle Clay Lid Seam Line */}
        <mesh position={[0, 0.095, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.044, 0.0018, 8, 24]} />
          <meshStandardMaterial color="#4a2218" roughness={0.62} />
        </mesh>
        {/* Solid Opaque Domed Zisha Clay Lid with Traditional Round Bead Finial (紫砂圆珠钮实体盖!) */}
        <mesh position={[0, 0.094, 0]} geometry={geos.teapotLid} material={zishaMat} castShadow receiveShadow />

        {/* Rising Wisps of Warm Oolong Tea Steam */}
        <group ref={steamRef} position={[0.125, 0.095, 0]}>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i}>
              <sphereGeometry args={[1, 8, 8]} />
              <meshStandardMaterial color="#fffaf0" transparent opacity={0.14} depthWrite={false} />
            </mesh>
          ))}
        </group>
      </group>

      {/* ==================== MATCHING YIXING ZISHA FAIRNESS PITCHER (同料紫砂公道杯 / 茶海) ==================== */}
      <group position={[0.018, 0.032, -0.045]} rotation={[0, 0.45, 0]} scale={0.92}>
        <mesh geometry={geos.fairnessPitcher} material={zishaMat} castShadow receiveShadow />
        <mesh geometry={geos.pitcherHandle} material={zishaMat} castShadow />
        {/* Warm Amber Tea Surface inside Zisha Pitcher */}
        <mesh position={[0, 0.056, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.031, 18]} />
          <meshStandardMaterial
            color="#d97706"
            emissive="#9a4e0c"
            emissiveIntensity={0.24}
            roughness={0.14}
          />
        </mesh>
      </group>

      {/* ==================== 3 MATCHING YIXING ZISHA TASTING CUPS ON WOOD COASTERS (同料紫砂品茗杯!) ==================== */}
      {cupSpots.map(([cx, cz], idx) => (
        <group key={idx} position={[cx, 0.032, cz]}>
          {/* Carved Rosewood Coaster (木质茶托) */}
          <mesh position={[0, 0.0035, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.043, 0.039, 0.007, 18]} />
            <meshStandardMaterial color="#4a2c1a" roughness={0.62} />
          </mesh>
          {/* Matching Sculpted Yixing Zisha Tasting Cup (同窑同色紫砂泥胎品茗杯) */}
          <mesh position={[0, 0.007, 0]} geometry={geos.tastingCup} material={zishaMat} castShadow receiveShadow />
          {/* Warm Amber Oolong Tea Liquid inside Zisha Cup */}
          <mesh position={[0, 0.039, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.0285, 18]} />
            <meshStandardMaterial
              color="#d97706"
              emissive="#9a4e0c"
              emissiveIntensity={0.22}
              roughness={0.14}
            />
          </mesh>
        </group>
      ))}

      {/* ==================== MINIATURE ZISHA CLAY TEA CADDY & BAMBOO SCOOP (同料紫砂茶叶罐 & 茶则) ==================== */}
      <group position={[-0.24, 0.032, -0.075]} scale={0.9}>
        <mesh geometry={geos.teaCaddy} material={zishaMat} castShadow receiveShadow />
        <mesh position={[0, 0.088, 0]} material={zishaMat} castShadow>
          <cylinderGeometry args={[0.024, 0.026, 0.014, 16]} />
        </mesh>
      </group>
      {/* Curved Bamboo Tea Scoop resting beside tray edge */}
      <mesh position={[0.04, 0.038, 0.082]} rotation={[0, 0.25, Math.PI / 2]} castShadow>
        <capsuleGeometry args={[0.008, 0.075, 4, 8]} />
        <meshStandardMaterial color="#cfa86e" roughness={0.68} />
      </mesh>
    </group>
  );
};
