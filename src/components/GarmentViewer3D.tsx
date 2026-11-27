import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  ChevronDown,
  ChevronUp,
  Hand,
  Move3d,
  RotateCcw,
  RotateCw,
  Sun,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ProductCategory } from '../types/store';

interface GarmentViewer3DProps {
  category: Exclude<ProductCategory, 'all'>;
  sku?: string;
  productName: string;
  primaryHex: string;
  accentHex: string;
  isDark?: boolean;
  bodyProportion?: {
    scaleX: number;
    scaleY: number;
    fitLabel?: string;
  };
}

type LightingMood = 'studio' | 'daylight' | 'gallery';

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3(0, 1.04, 0);

/**
 * Generates a realistic seamless cotton/linen/twill ALBEDO texture (sRGB)
 * so close-up zoom reveals genuine interlocking yarn color variation & organic slub.
 */
function createCottonAlbedoTexture(
  baseHex: string,
  weaveType: 'fleece' | 'linen' | 'tech' | 'jersey' | 'twill',
  maxAniso = 4
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const base = new THREE.Color(baseHex);
  const r0 = Math.round(base.r * 255);
  const g0 = Math.round(base.g * 255);
  const b0 = Math.round(base.b * 255);

  if (ctx) {
    const img = ctx.createImageData(size, size);
    const freq = weaveType === 'tech' ? 140 : weaveType === 'linen' ? 88 : 112;
    const contrast = weaveType === 'linen' ? 14 : weaveType === 'fleece' ? 9 : weaveType === 'tech' ? 5 : 11;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const warp = Math.sin((x / size) * Math.PI * freq);
        const weft = Math.sin((y / size) * Math.PI * freq);
        const diag = Math.sin(((x + y) / size) * Math.PI * (freq * 0.6));
        const slub =
          weaveType === 'linen'
            ? Math.sin(x * 0.14) * Math.cos(y * 0.41) * 0.85
            : Math.sin(x * 0.27 + y * 0.13) * Math.cos(y * 0.31 - x * 0.09) * 0.45;

        const delta = (warp * 0.35 + weft * 0.35 + diag * 0.25 + slub) * contrast;
        const idx = (y * size + x) * 4;
        img.data[idx] = THREE.MathUtils.clamp(Math.round(r0 + delta), 0, 255);
        img.data[idx + 1] = THREE.MathUtils.clamp(Math.round(g0 + delta), 0, 255);
        img.data[idx + 2] = THREE.MathUtils.clamp(Math.round(b0 + delta), 0, 255);
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a high-definition tangent-space normal map from a woven height field.
 */
function createWeaveNormalTexture(
  mode: 'twill' | 'rib' | 'jersey',
  maxAniso = 4
): THREE.CanvasTexture {
  const size = 512;
  const heightMap = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (mode === 'rib') {
        heightMap[y * size + x] =
          0.5 +
          0.44 * Math.sin((x / size) * Math.PI * 64) +
          0.12 * Math.sin((y / size) * Math.PI * 104);
      } else if (mode === 'jersey') {
        // Interlocking V-knit jersey loops
        const row = Math.sin((y / size) * Math.PI * 130);
        const col = Math.sin((x / size) * Math.PI * 130 + Math.abs((y % 8) - 4) * 0.45);
        heightMap[y * size + x] = 0.5 + 0.32 * col + 0.16 * row;
      } else {
        const diag = Math.sin(((x + y) / size) * Math.PI * 96);
        const weft = Math.sin((x / size) * Math.PI * 160) * 0.34;
        const warp = Math.sin((y / size) * Math.PI * 160) * 0.34;
        const slub = Math.sin(x * 0.19 + y * 0.07) * Math.cos(y * 0.23 - x * 0.11) * 0.08;
        heightMap[y * size + x] = 0.5 + 0.28 * diag + weft + warp + slub;
      }
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(size, size);
    const strength = mode === 'rib' ? 3.5 : 2.4;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const xm = (x - 1 + size) % size;
        const xp = (x + 1) % size;
        const ym = (y - 1 + size) % size;
        const yp = (y + 1) % size;

        const dx = (heightMap[y * size + xp] - heightMap[y * size + xm]) * strength;
        const dy = (heightMap[yp * size + x] - heightMap[ym * size + x]) * strength;
        const nz = 1.0;
        const invLen = 1 / Math.sqrt(dx * dx + dy * dy + nz * nz);

        const idx = (y * size + x) * 4;
        img.data[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
        img.data[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
        img.data[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(mode === 'rib' ? 7 : 12, mode === 'rib' ? 3.5 : 12);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a linear cotton micro-roughness map so zoomed light glints across cotton fibers.
 */
function createCottonRoughnessTexture(maxAniso = 4): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const weave =
          0.5 +
          0.25 * Math.sin(((x + y) / size) * Math.PI * 64) +
          0.2 * Math.sin((x / size) * Math.PI * 96) * Math.cos((y / size) * Math.PI * 96);
        const val = Math.round(THREE.MathUtils.clamp(208 + weave * 42, 180, 252));
        const idx = (y * size + x) * 4;
        img.data[idx] = val;
        img.data[idx + 1] = val;
        img.data[idx + 2] = val;
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 12);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates crisp Arabic graphic / crest texture for chest embroidery or oversized back/chest print.
 */
function createChestArtworkTexture(
  emblemHex: string,
  mode: 'crest' | 'tee-calligraphy',
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 1024, 1024);

    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;

    if (mode === 'tee-calligraphy') {
      // Bold contemporary geometric Arabic composition matching «تيشيرت خط الصندوقي»
      ctx.save();
      ctx.translate(512, 460);

      // Architectural double frame
      ctx.strokeStyle = emblemHex;
      ctx.lineWidth = 18;
      ctx.strokeRect(-260, -240, 520, 480);
      ctx.lineWidth = 6;
      ctx.globalAlpha = 0.55;
      ctx.strokeRect(-235, -215, 470, 430);
      ctx.globalAlpha = 1;

      // Geometric vision emblem
      ctx.beginPath();
      ctx.moveTo(-120, -90);
      ctx.quadraticCurveTo(0, -175, 120, -90);
      ctx.quadraticCurveTo(0, -5, -120, -90);
      ctx.lineWidth = 16;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -135);
      ctx.lineTo(42, -90);
      ctx.lineTo(0, -45);
      ctx.lineTo(-42, -90);
      ctx.closePath();
      ctx.fillStyle = emblemHex;
      ctx.fill();

      // Calligraphic wordmark
      ctx.fillStyle = emblemHex;
      ctx.font = '700 180px "Readex Pro", "IBM Plex Sans Arabic", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('رؤية', 0, 75);

      ctx.font = '600 44px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText('خـط · القـاهرة · ٢٦', 0, 185);
      ctx.restore();
    } else {
      // Refined satin-stitched chest emblem
      ctx.save();
      ctx.translate(512, 405);

      ctx.strokeStyle = emblemHex;
      ctx.lineWidth = 22;
      ctx.strokeRect(-145, -145, 290, 290);

      ctx.beginPath();
      ctx.moveTo(-115, 0);
      ctx.quadraticCurveTo(0, -108, 115, 0);
      ctx.quadraticCurveTo(0, 108, -115, 0);
      ctx.lineWidth = 18;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -58);
      ctx.lineTo(58, 0);
      ctx.lineTo(0, 58);
      ctx.lineTo(-58, 0);
      ctx.closePath();
      ctx.fillStyle = emblemHex;
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fillStyle = emblemHex === '#FFFFFF' ? '#C8102E' : '#FFFFFF';
      ctx.fill();
      ctx.restore();

      ctx.shadowColor = 'rgba(0,0,0,0.22)';
      ctx.shadowBlur = 7;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = emblemHex;
      ctx.font = '700 132px "Readex Pro", "IBM Plex Sans Arabic", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('رؤية', 512, 695);

      ctx.font = '600 42px "IBM Plex Sans Arabic", sans-serif';
      ctx.globalAlpha = 0.88;
      ctx.fillText('القاهرة · الإصدار الأول', 512, 805);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function createNeckLabelTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#141416';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#C8102E';
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, 484, 228);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 72px "Readex Pro", "IBM Plex Sans Arabic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('رؤية', 256, 108);

    ctx.fillStyle = '#C8102E';
    ctx.font = '600 28px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('صُنع في مصر · قطن 100%', 256, 184);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
    grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.2)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Evaluates realistic chest Z depth at normalized height t (0=hem, 1=collar) and radial angle.
 * Shared so kangaroo pockets, plackets, and chest crests wrap flush against the cloth surface!
 */
function sampleTorsoRadii(
  t: number,
  angle: number,
  height: number,
  shoulderRx: number,
  chestRx: number,
  hemRx: number,
  boxyFactor: number
) {
  let rx = hemRx;
  let rz = hemRx * 0.58;

  if (t < 0.72) {
    const k = t / 0.72;
    // Slight natural waist taper then gentle chest expansion
    const waistDip = Math.sin(k * Math.PI) * -0.015 * (boxyFactor < 1.03 ? 1 : 0.25);
    rx = THREE.MathUtils.lerp(hemRx, chestRx, Math.sin(k * Math.PI * 0.5)) * boxyFactor + waistDip;
    rz = THREE.MathUtils.lerp(hemRx * 0.58, chestRx * 0.64, Math.sin(k * Math.PI * 0.55));
  } else {
    const k = (t - 0.72) / 0.28;
    const curve = Math.cos(k * Math.PI * 0.5);
    rx = THREE.MathUtils.lerp(shoulderRx * 0.36, chestRx * boxyFactor, Math.pow(curve, 0.58));
    rz = THREE.MathUtils.lerp(shoulderRx * 0.27, chestRx * 0.64, Math.pow(curve, 0.7));
  }

  const frontFactor = Math.max(0, Math.sin(angle));
  const backFactor = Math.max(0, -Math.sin(angle));
  const chestFullness = frontFactor * Math.sin(Math.min(1, t / 0.88) * Math.PI) * 0.036;
  const shoulderBlade = backFactor * Math.sin(t * Math.PI) * 0.014;
  const lumbarDip = backFactor * Math.exp(-Math.pow(t - 0.34, 2) * 24) * -0.018;

  // Natural gravity drape folds strongest near hem and subtle ribs
  const foldAmp = (1 - t * 0.82) * 0.013;
  const folds =
    Math.sin(angle * 7 + t * 4.2) * foldAmp +
    Math.cos(angle * 11 - t * 2.8) * (foldAmp * 0.42);

  const nx = Math.cos(angle) * (rx + folds);
  const nz = Math.sin(angle) * (rz + chestFullness + shoulderBlade + lumbarDip + folds);

  // Clavicle / drop-shoulder slope near neck & outer edges
  const edgeDrop = t > 0.76 ? -Math.abs(Math.cos(angle)) * (t - 0.76) * 0.16 : 0;
  // Soft rounded front collar scoop
  const frontNeckScoop = t > 0.9 ? -frontFactor * (t - 0.9) * 0.22 : 0;
  const y = (t - 0.5) * height + edgeDrop + frontNeckScoop;

  // Soft baked ambient occlusion factor in folds & underarm zones
  const foldAO = THREE.MathUtils.clamp(0.93 + folds * 3.8 - (t < 0.08 ? 0.05 : 0), 0.78, 1.0);

  return { x: nx, y, z: nz, ao: foldAO };
}

/**
 * Sculpts an anatomical ghost-mannequin garment torso with vertex-baked fabric fold AO.
 */
function createSculptedTorsoGeometry(
  height: number,
  shoulderRx: number,
  chestRx: number,
  hemRx: number,
  boxyFactor = 1.0
): THREE.BufferGeometry {
  const radialSegs = 72;
  const heightSegs = 48;
  const geo = new THREE.CylinderGeometry(1, 1, height, radialSegs, heightSegs, true);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y + height / 2) / height, 0, 1);
    const angle = Math.atan2(z, x);

    const s = sampleTorsoRadii(t, angle, height, shoulderRx, chestRx, hemRx, boxyFactor);
    pos.setXYZ(i, s.x, s.y, s.z);

    colors[i * 3] = s.ao;
    colors[i * 3 + 1] = s.ao;
    colors[i * 3 + 2] = s.ao;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts a relaxed downward-draped sleeve merging organically into the drop shoulder,
 * complete with natural elbow stacking folds and vertex-baked underarm AO.
 */
function createNaturalSleeveGeometry(
  side: -1 | 1,
  isShort: boolean,
  boxyFactor = 1.0
): THREE.BufferGeometry {
  // Sleeves hang naturally near the sides (luxury editorial drape, NOT a stiff T-pose)
  const points = isShort
    ? [
        new THREE.Vector3(side * 0.255 * boxyFactor, 0.34, 0.0),
        new THREE.Vector3(side * 0.355 * boxyFactor, 0.25, 0.015),
        new THREE.Vector3(side * 0.425 * boxyFactor, 0.13, 0.03),
      ]
    : [
        new THREE.Vector3(side * 0.25, 0.345, -0.005),
        new THREE.Vector3(side * 0.355, 0.23, 0.01),
        new THREE.Vector3(side * 0.395, 0.05, 0.025),
        new THREE.Vector3(side * 0.388, -0.13, 0.055),
        new THREE.Vector3(side * 0.37, -0.29, 0.09),
      ];

  const curve = new THREE.CatmullRomCurve3(points);
  const segs = isShort ? 22 : 40;
  const radial = 32;
  const geo = new THREE.TubeGeometry(curve, segs, 1, radial, false);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const ringIdx = Math.floor(i / (radial + 1));
    const u = ringIdx / segs;
    const center = curve.getPointAt(Math.min(1, u));

    const dx = pos.getX(i) - center.x;
    const dy = pos.getY(i) - center.y;
    const dz = pos.getZ(i) - center.z;

    const baseR = isShort
      ? THREE.MathUtils.lerp(0.145, 0.122, u)
      : THREE.MathUtils.lerp(0.15, 0.072, Math.pow(u, 0.88));

    // Realistic stacked cotton folds near elbow & wrist
    const crease =
      !isShort && u > 0.32 && u < 0.92
        ? Math.sin((u - 0.32) * 34) * 0.0075 * Math.sin(u * Math.PI)
        : 0;

    const scale = baseR + crease;
    pos.setXYZ(
      i,
      center.x + dx * scale * 0.96,
      center.y + dy * scale,
      center.z + dz * scale * 0.88
    );

    // Subtle underarm and inner elbow shading
    const innerBias = dx * side < 0 ? 0.88 : 0.98;
    const ao = THREE.MathUtils.clamp(innerBias + crease * 5, 0.78, 1.0);
    colors[i * 3] = ao;
    colors[i * 3 + 1] = ao;
    colors[i * 3 + 2] = ao;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts a genuine folded multi-panel Hoodie Hood draped behind the neck (never a sphere!).
 */
function createDrapedHoodGeometry(): THREE.BufferGeometry {
  const segsU = 36; // wrap left -> back -> right
  const segsV = 24; // base collar -> folded back drape -> outer rim
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segsV; iv++) {
    const v = iv / segsV; // 0 = collar seam, 1 = outer draped back fold
    for (let iu = 0; iu <= segsU; iu++) {
      const u = iu / segsU; // 0 -> 1 wraps around neck from front-left around back to front-right
      const theta = THREE.MathUtils.lerp(-Math.PI * 0.72, Math.PI * 0.72, u); // 0 is pure back (-Z)

      // Outer radius swells behind the neck and flattens into soft layered cloth drape
      const backWeight = Math.cos(theta * 0.65);
      const radiusX = THREE.MathUtils.lerp(0.145, 0.215, Math.sin(v * Math.PI * 0.75));
      const radiusZ = THREE.MathUtils.lerp(0.12, 0.24, Math.sin(v * Math.PI * 0.85)) * (0.7 + 0.45 * backWeight);

      const x = Math.sin(theta) * radiusX;
      const z = -Math.cos(theta) * radiusZ - v * 0.06 * backWeight;
      // Lift up around neck then fold softly backward
      const lift = Math.sin(v * Math.PI * 0.92) * 0.22 * (0.45 + 0.55 * backWeight);
      const clothWave = Math.sin(theta * 4 + v * 5) * 0.012 * v;
      const y = lift + clothWave - (v > 0.75 ? (v - 0.75) * 0.14 * backWeight : 0);

      positions.push(x, y, z);
      uvs.push(u * 2, v * 2);

      const ao = THREE.MathUtils.clamp(0.84 + v * 0.14 - (1 - Math.abs(theta) / Math.PI) * 0.04, 0.76, 1.0);
      colors.push(ao, ao, ao);
    }
  }

  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = iv * (segsU + 1) + iu;
      const b = a + 1;
      const c = a + (segsU + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts a curved Kangaroo Pocket that wraps tightly against the front torso curvature.
 */
function createCurvedKangarooPocketGeometry(
  torsoHeight: number,
  shoulderRx: number,
  chestRx: number,
  hemRx: number
): THREE.BufferGeometry {
  const segsX = 24;
  const segsY = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const tBottom = 0.11;
  const tTop = 0.34;

  for (let iy = 0; iy <= segsY; iy++) {
    const v = iy / segsY;
    const t = THREE.MathUtils.lerp(tBottom, tTop, v);
    // Taper top width neatly into angled hand openings
    const maxAngleSpan = THREE.MathUtils.lerp(0.62, 0.44, v);

    for (let ix = 0; ix <= segsX; ix++) {
      const u = ix / segsX;
      const angle = THREE.MathUtils.lerp(Math.PI / 2 - maxAngleSpan, Math.PI / 2 + maxAngleSpan, u);
      const surf = sampleTorsoRadii(t, angle, torsoHeight, shoulderRx, chestRx, hemRx, 1.0);

      // Slightly offset outward to give 420gsm fleece layer thickness
      const puff = 0.011 + Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.008;
      positions.push(surf.x * 1.01, surf.y, surf.z + puff);
      uvs.push(u * 1.5, v * 1.2);

      const edgeAO = 0.88 + Math.sin(v * Math.PI) * 0.1;
      colors.push(edgeAO, edgeAO, edgeAO);
    }
  }

  for (let iy = 0; iy < segsY; iy++) {
    for (let ix = 0; ix < segsX; ix++) {
      const a = iy * (segsX + 1) + ix;
      const b = a + 1;
      const c = a + (segsX + 1);
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createStitchSeam(
  points: THREE.Vector3[],
  material: THREE.Material,
  radius = 0.0038
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, 36, radius, 8, false);
  return new THREE.Mesh(geo, material);
}

export function GarmentViewer3D({
  category,
  sku = '',
  productName,
  primaryHex,
  accentHex,
  isDark = false,
  bodyProportion,
}: GarmentViewer3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [lightingMood, setLightingMood] = useState<LightingMood>('studio');
  const [hasInteracted, setHasInteracted] = useState(false);

  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  const weaveType: 'fleece' | 'linen' | 'tech' | 'jersey' | 'twill' =
    category === 'hoodies'
      ? 'fleece'
      : sku === 'RY-OS-02'
        ? 'linen'
        : category === 'outerwear'
          ? 'tech'
          : category === 'tees'
            ? 'jersey'
            : 'twill';

  const sceneRefs = useRef<{
    fabricMat?: THREE.MeshPhysicalMaterial;
    ribMat?: THREE.MeshPhysicalMaterial;
    trimMat?: THREE.MeshPhysicalMaterial;
    stitchMat?: THREE.MeshStandardMaterial;
    hardwareMat?: THREE.MeshStandardMaterial;
    crestMat?: THREE.MeshStandardMaterial;
    albedoTexture?: THREE.CanvasTexture;
    crestTexture?: THREE.CanvasTexture;
    hemiLight?: THREE.HemisphereLight;
    keyLight?: THREE.DirectionalLight;
    rimLight?: THREE.DirectionalLight;
    garmentGroup?: THREE.Group;
    scene?: THREE.Scene;
    camera?: THREE.PerspectiveCamera;
    controls?: OrbitControls;
    maxAniso?: number;
    setPreset?: (preset: 'front' | 'back' | 'angle' | 'detail') => void;
    zoomBy?: (factor: number) => void;
    requestRender?: () => void;
  }>({});

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 440;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    const bgHex = isDark ? 0x161618 : 0xf4f4f5;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 5.5, 13);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 0.92;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.08, 40);
    camera.position.set(0.68, 1.24, 2.55);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.02, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 1.05;
    controls.minDistance = 0.62;
    controls.maxDistance = 4.4;
    controls.minPolarAngle = Math.PI * 0.16;
    controls.maxPolarAngle = Math.PI * 0.66;
    // Silky smooth touch rotation (1 finger) & pinch-to-zoom + rotate (2 fingers)
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_ROTATE,
    };
    controls.autoRotate = !isSoftwareGl && autoRotateRef.current;
    controls.autoRotateSpeed = 1.15;
    controls.update();

    // 3-Point Warm/Cool Studio Ambient & Key Lighting + Dual Softboxes
    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x3f3f46, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.85);
    keyLight.position.set(2.5, 4.0, 3.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    const d = 1.85;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe0f2fe, 1.05);
    rimLight.position.set(-2.6, 2.5, -2.8);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softboxL = new THREE.RectAreaLight(0xfffaf0, 2.1, 1.9, 2.5);
      softboxL.position.set(-2.4, 1.6, 2.0);
      softboxL.lookAt(0, 1.02, 0);
      scene.add(softboxL);

      const softboxR = new THREE.RectAreaLight(0xeff6ff, 1.35, 1.6, 2.2);
      softboxR.position.set(2.3, 1.4, 1.8);
      softboxR.lookAt(0, 1.02, 0);
      scene.add(softboxR);
    }

    // Minimalist Gallery Plinth & Soft Contact Shadow Grounding (Ghost Mannequin Presentation)
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.86, 0.92, 0.05, 64),
      new THREE.MeshStandardMaterial({
        color: isDark ? 0x222226 : 0xe4e4e7,
        roughness: 0.45,
        metalness: 0.14,
      })
    );
    pedestal.position.y = 0.025;
    pedestal.receiveShadow = !isSoftwareGl;
    scene.add(pedestal);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.865, 0.008, 12, 72),
      new THREE.MeshStandardMaterial({
        color: 0xc8102e,
        roughness: 0.25,
        metalness: 0.72,
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.052;
    scene.add(ring);

    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.72, 1.72),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.48,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.055;
    scene.add(shadowPlane);

    // High-Definition Cotton Albedo, Normal & Roughness Maps
    const normalMode = category === 'tees' ? 'jersey' : 'twill';
    const twillNormal = createWeaveNormalTexture(normalMode, maxAniso);
    const ribNormal = createWeaveNormalTexture('rib', maxAniso);
    const cottonRoughness = createCottonRoughnessTexture(maxAniso);
    const albedoTexture = createCottonAlbedoTexture(primaryHex, weaveType, maxAniso);

    const isTechShell = weaveType === 'tech';
    const fabricMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: albedoTexture,
      vertexColors: true,
      roughness: isTechShell ? 0.56 : 0.9,
      roughnessMap: cottonRoughness,
      metalness: isTechShell ? 0.08 : 0.02,
      sheen: isTechShell ? 0.35 : 0.85,
      sheenRoughness: isTechShell ? 0.42 : 0.62,
      sheenColor: new THREE.Color(0xffffff),
      normalMap: twillNormal,
      normalScale: new THREE.Vector2(isTechShell ? 0.32 : 0.55, isTechShell ? 0.32 : 0.55),
      side: THREE.DoubleSide,
    });

    const ribMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(primaryHex),
      roughness: 0.86,
      metalness: 0.02,
      sheen: 0.65,
      sheenRoughness: 0.7,
      sheenColor: new THREE.Color(0xffffff),
      normalMap: ribNormal,
      normalScale: new THREE.Vector2(0.9, 0.9),
    });

    const trimMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(accentHex),
      roughness: 0.78,
      metalness: 0.04,
      sheen: 0.5,
      sheenRoughness: 0.65,
      normalMap: twillNormal,
      normalScale: new THREE.Vector2(0.32, 0.32),
    });

    const stitchMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentHex),
      roughness: 0.62,
      metalness: 0.08,
    });

    // Mother-of-pearl sheen for Overshirt buttons, brushed metal for Bomber/Trousers/Aglets
    const isOvershirt = sku === 'RY-OS-02';
    const hardwareMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(
        isOvershirt ? 0xf8f6f0 : accentHex === '#FFFFFF' ? 0xf4f4f5 : 0xc8102e
      ),
      roughness: isOvershirt ? 0.16 : 0.22,
      metalness: isOvershirt ? 0.15 : 0.85,
      clearcoat: isOvershirt ? 1.0 : 0.3,
      iridescence: isOvershirt ? 0.75 : 0,
    });

    const artMode = category === 'tees' ? 'tee-calligraphy' : 'crest';
    const crestTexture = createChestArtworkTexture(accentHex, artMode, maxAniso);
    const crestMat = new THREE.MeshStandardMaterial({
      map: crestTexture,
      transparent: true,
      alphaTest: 0.08,
      roughness: category === 'tees' ? 0.75 : 0.58,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    const neckLabelTex = createNeckLabelTexture(maxAniso);
    const neckLabelMat = new THREE.MeshStandardMaterial({
      map: neckLabelTex,
      roughness: 0.75,
      metalness: 0.05,
    });

    // Recessed inner-collar shadow form for authentic ghost-mannequin depth
    const innerShadowMat = new THREE.MeshPhysicalMaterial({
      color: 0x18181b,
      roughness: 0.92,
      sheen: 0.3,
      sheenColor: new THREE.Color(0x3f3f46),
      side: THREE.DoubleSide,
    });

    const garmentGroup = new THREE.Group();
    garmentGroup.position.y = 0.05;

    const isTrousersOnly = category === 'bottoms' && sku !== 'RY-ST-06';
    const isCapsuleSet = sku === 'RY-ST-06';
    const isBomber = category === 'outerwear' && !isOvershirt;

    if (isTrousersOnly) {
      // Unified Sculpted Pelvis/Waistband + Seamless Wide-Leg Pleated Trousers
      const waistGeo = new THREE.CylinderGeometry(0.275, 0.305, 0.2, 56, 8);
      const wp = waistGeo.attributes.position;
      const wColors = new Float32Array(wp.count * 3);
      for (let i = 0; i < wp.count; i++) {
        const ang = Math.atan2(wp.getZ(i), wp.getX(i));
        const fold = Math.sin(ang * 6) * 0.005;
        wp.setXYZ(i, wp.getX(i) * 1.16 + fold, wp.getY(i), wp.getZ(i) * 0.72 + fold);
        const ao = 0.92 + fold * 4;
        wColors[i * 3] = ao;
        wColors[i * 3 + 1] = ao;
        wColors[i * 3 + 2] = ao;
      }
      waistGeo.setAttribute('color', new THREE.BufferAttribute(wColors, 3));
      waistGeo.computeVertexNormals();
      const waist = new THREE.Mesh(waistGeo, fabricMat);
      waist.position.y = 1.46;
      waist.castShadow = !isSoftwareGl;
      garmentGroup.add(waist);

      // Woven Utility Belt + 5 Loops + Matte Cobra Buckle + Draped Tail
      const belt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.286, 0.292, 0.052, 52),
        trimMat
      );
      belt.position.y = 1.5;
      belt.scale.set(1.17, 1, 0.73);
      garmentGroup.add(belt);

      const loopGeo = new THREE.BoxGeometry(0.022, 0.072, 0.022);
      const loopAngles = [-0.52, 0.52, 1.55, -2.05, 2.05];
      for (const a of loopAngles) {
        const loop = new THREE.Mesh(loopGeo, fabricMat);
        loop.position.set(Math.sin(a) * 0.335, 1.5, Math.cos(a) * 0.22);
        loop.rotation.y = a;
        garmentGroup.add(loop);
      }

      const buckleFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.095, 0.07, 0.028),
        hardwareMat
      );
      buckleFrame.position.set(0, 1.5, 0.22);
      garmentGroup.add(buckleFrame);

      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.075, 1.495, 0.22),
        new THREE.Vector3(-0.12, 1.37, 0.232),
        new THREE.Vector3(-0.135, 1.18, 0.215),
      ]);
      const beltTail = new THREE.Mesh(
        new THREE.TubeGeometry(tailCurve, 22, 0.021, 8, false),
        trimMat
      );
      beltTail.scale.set(1.08, 1, 0.35);
      garmentGroup.add(beltTail);

      // Sculpted Wide-Leg Pleated Trouser Legs with Knife Pleats & Knee Drape
      const createLeg = (side: -1 | 1) => {
        const legGeo = new THREE.CylinderGeometry(0.168, 0.148, 1.12, 42, 34, true);
        const p = legGeo.attributes.position;
        const lColors = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) {
          const lx = p.getX(i);
          const ly = p.getY(i);
          const lz = p.getZ(i);
          const u = (ly + 0.56) / 1.12;
          const ang = Math.atan2(lz, lx);
          const pleat = Math.exp(-Math.pow(ang - Math.PI / 2, 2) * 20) * 0.024 * Math.sin(u * Math.PI);
          const drape = Math.sin(ang * 5 + u * 4.5) * 0.008;
          p.setXYZ(i, lx * (1 + drape), ly, lz * 0.84 + pleat);
          const ao = THREE.MathUtils.clamp(0.91 + pleat * 2.5 - (1 - u) * 0.04, 0.78, 1.0);
          lColors[i * 3] = ao;
          lColors[i * 3 + 1] = ao;
          lColors[i * 3 + 2] = ao;
        }
        legGeo.setAttribute('color', new THREE.BufferAttribute(lColors, 3));
        legGeo.computeVertexNormals();
        const mesh = new THREE.Mesh(legGeo, fabricMat);
        mesh.position.set(side * 0.16, 0.88, 0);
        mesh.rotation.z = side * 0.032;
        mesh.castShadow = !isSoftwareGl;
        mesh.receiveShadow = !isSoftwareGl;
        return mesh;
      };
      garmentGroup.add(createLeg(-1), createLeg(1));

      for (const side of [-1, 1] as const) {
        const cuff = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15, 0.15, 0.045, 36),
          fabricMat
        );
        cuff.position.set(side * 0.178, 0.34, 0);
        cuff.scale.set(1, 1, 0.85);
        garmentGroup.add(cuff);

        const pocketSeam = createStitchSeam(
          [
            new THREE.Vector3(side * 0.305, 1.45, 0.07),
            new THREE.Vector3(side * 0.32, 1.34, 0.11),
            new THREE.Vector3(side * 0.325, 1.24, 0.12),
          ],
          stitchMat
        );
        garmentGroup.add(pocketSeam);
      }
    } else {
      // Ghost-Mannequin Sculpted Upper-Body Torso (Floating cleanly without exposed stick pole)
      const torsoHeight = isBomber || isCapsuleSet ? 0.76 : 0.86;
      const torsoY = isCapsuleSet ? 1.28 : 0.96;
      const boxy = category === 'tees' ? 1.07 : 1.0;

      const torsoGeo = createSculptedTorsoGeometry(torsoHeight, 0.33, 0.325, 0.305, boxy);
      const torso = new THREE.Mesh(torsoGeo, fabricMat);
      torso.position.y = torsoY;
      torso.castShadow = !isSoftwareGl;
      torso.receiveShadow = !isSoftwareGl;
      garmentGroup.add(torso);

      // Recessed Inner Collar Lining & Woven "رؤية · صنع في مصر" Label
      const neckLining = new THREE.Mesh(
        new THREE.CylinderGeometry(0.122, 0.145, 0.14, 36, 1, true),
        innerShadowMat
      );
      neckLining.position.y = torsoY + torsoHeight * 0.43;
      neckLining.scale.set(1.0, 1, 0.76);
      garmentGroup.add(neckLining);

      const wovenTag = new THREE.Mesh(
        new THREE.PlaneGeometry(0.082, 0.04),
        neckLabelMat
      );
      wovenTag.position.set(0, torsoY + torsoHeight * 0.45, -0.095);
      garmentGroup.add(wovenTag);

      // Relaxed Downward-Draped Sleeves + Seamless Drop-Shoulder Caps
      const isShort = category === 'tees';
      const sleeveOffsetY = torsoY + 0.045;

      const leftSleeve = new THREE.Mesh(createNaturalSleeveGeometry(-1, isShort, boxy), fabricMat);
      leftSleeve.position.y = sleeveOffsetY;
      leftSleeve.castShadow = !isSoftwareGl;
      garmentGroup.add(leftSleeve);

      const rightSleeve = new THREE.Mesh(createNaturalSleeveGeometry(1, isShort, boxy), fabricMat);
      rightSleeve.position.y = sleeveOffsetY;
      rightSleeve.castShadow = !isSoftwareGl;
      garmentGroup.add(rightSleeve);

      // Ribbed Waist Hem & Sleeve Cuffs (Hoodie / Bomber / Capsule)
      if (category === 'hoodies' || isBomber || isCapsuleSet) {
        const ribHem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.308, 0.296, 0.072, 52),
          ribMat
        );
        ribHem.position.y = torsoY - torsoHeight / 2 + 0.036;
        ribHem.scale.set(1.0, 1, 0.59);
        garmentGroup.add(ribHem);

        for (const side of [-1, 1] as const) {
          const cuff = new THREE.Mesh(
            new THREE.CylinderGeometry(0.074, 0.068, 0.068, 28),
            ribMat
          );
          cuff.position.set(side * 0.37, sleeveOffsetY - 0.3, 0.095);
          cuff.rotation.z = side * -0.05;
          cuff.rotation.x = 0.16;
          garmentGroup.add(cuff);
        }
      }

      // Drop-Shoulder & Armhole Contrast Stitching
      for (const side of [-1, 1] as const) {
        const shoulderStitch = createStitchSeam(
          [
            new THREE.Vector3(side * 0.13, torsoY + torsoHeight * 0.46, 0.01),
            new THREE.Vector3(side * 0.22, torsoY + torsoHeight * 0.42, 0.01),
            new THREE.Vector3(side * 0.295 * boxy, torsoY + torsoHeight * 0.36, 0.0),
          ],
          stitchMat,
          0.0034
        );
        garmentGroup.add(shoulderStitch);
      }

      // Curved Chest Embroidery / Architectural Calligraphy Artwork hugging chest arc
      const crestGeo = new THREE.PlaneGeometry(0.24, 0.24, 14, 14);
      const cp = crestGeo.attributes.position;
      for (let i = 0; i < cp.count; i++) {
        const cx = cp.getX(i);
        cp.setZ(i, -cx * cx * 1.65);
      }
      crestGeo.computeVertexNormals();
      const crestMesh = new THREE.Mesh(crestGeo, crestMat);
      if (category === 'tees') {
        crestMesh.position.set(0, torsoY + 0.13, 0.228);
        crestMesh.scale.set(1.38, 1.38, 1);
      } else if (isOvershirt) {
        crestMesh.position.set(0.13, torsoY + 0.14, 0.214);
        crestMesh.rotation.y = 0.22;
        crestMesh.scale.set(0.52, 0.52, 1);
      } else {
        crestMesh.position.set(-0.13, torsoY + 0.15, 0.214);
        crestMesh.rotation.y = -0.22;
        crestMesh.scale.set(0.66, 0.66, 1);
      }
      garmentGroup.add(crestMesh);

      // SKU-Exact Sculpted Tailoring Details
      if (category === 'hoodies') {
        // Multi-panel Folded Cloth Hood draped smoothly behind collar
        const hood = new THREE.Mesh(createDrapedHoodGeometry(), fabricMat);
        hood.position.set(0, torsoY + torsoHeight * 0.44, -0.02);
        hood.castShadow = !isSoftwareGl;
        garmentGroup.add(hood);

        // Crossover Hood Collar Neckline
        const hoodCollar = new THREE.Mesh(
          new THREE.TorusGeometry(0.145, 0.024, 16, 44),
          fabricMat
        );
        hoodCollar.rotation.x = Math.PI * 0.46;
        hoodCollar.position.set(0, torsoY + torsoHeight * 0.45, 0.005);
        hoodCollar.scale.set(1.06, 0.84, 1);
        garmentGroup.add(hoodCollar);

        // Eyelets + Braided Cotton Drawcords + Brushed Metal Aglets
        for (const side of [-1, 1] as const) {
          const eyelet = new THREE.Mesh(
            new THREE.TorusGeometry(0.01, 0.0032, 8, 18),
            hardwareMat
          );
          eyelet.position.set(side * 0.052, torsoY + torsoHeight * 0.41, 0.168);
          garmentGroup.add(eyelet);

          const cordCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.052, torsoY + torsoHeight * 0.41, 0.168),
            new THREE.Vector3(side * 0.06, torsoY + 0.24, 0.218),
            new THREE.Vector3(side * 0.05, torsoY + 0.11, 0.224),
          ]);
          const cord = new THREE.Mesh(
            new THREE.TubeGeometry(cordCurve, 20, 0.006, 8, false),
            trimMat
          );
          garmentGroup.add(cord);

          const aglet = new THREE.Mesh(
            new THREE.CylinderGeometry(0.008, 0.008, 0.026, 12),
            hardwareMat
          );
          aglet.position.set(side * 0.05, torsoY + 0.095, 0.224);
          garmentGroup.add(aglet);
        }

        // Flush-Wrapped Kangaroo Pocket hugging the exact chest/waist surface
        const pocketMesh = new THREE.Mesh(
          createCurvedKangarooPocketGeometry(torsoHeight, 0.33, 0.325, 0.305),
          fabricMat
        );
        pocketMesh.position.y = torsoY;
        pocketMesh.castShadow = !isSoftwareGl;
        garmentGroup.add(pocketMesh);

        const pocketTopStitch = createStitchSeam(
          [
            new THREE.Vector3(-0.125, torsoY - 0.13, 0.205),
            new THREE.Vector3(0, torsoY - 0.13, 0.222),
            new THREE.Vector3(0.125, torsoY - 0.13, 0.205),
          ],
          stitchMat,
          0.0032
        );
        garmentGroup.add(pocketTopStitch);
      } else if (isOvershirt || isBomber || isCapsuleSet) {
        // Mandarin Stand Collar (Overshirt/Capsule) or Ribbed Bomber Collar
        const collarMat = isBomber ? ribMat : fabricMat;
        const collar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.145, 0.162, 0.075, 42, 1, true),
          collarMat
        );
        collar.material.side = THREE.DoubleSide;
        collar.position.set(0, torsoY + torsoHeight * 0.46, -0.005);
        collar.scale.set(1.06, 1, 0.82);
        garmentGroup.add(collar);

        // Curved Front Placket hugging torso profile + 5 Buttons/Snaps
        const placket = new THREE.Mesh(
          new THREE.BoxGeometry(0.052, torsoHeight * 0.86, 0.016),
          fabricMat
        );
        placket.position.set(0, torsoY - 0.01, 0.214);
        garmentGroup.add(placket);

        const placketStitch = createStitchSeam(
          [
            new THREE.Vector3(0.024, torsoY + torsoHeight * 0.4, 0.215),
            new THREE.Vector3(0.024, torsoY, 0.226),
            new THREE.Vector3(0.024, torsoY - torsoHeight * 0.4, 0.21),
          ],
          stitchMat,
          0.003
        );
        garmentGroup.add(placketStitch);

        const btnGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.012, 20);
        for (let i = 0; i < 5; i++) {
          const btn = new THREE.Mesh(btnGeo, hardwareMat);
          btn.rotation.x = Math.PI / 2;
          const by = torsoY - torsoHeight * 0.34 + i * (torsoHeight * 0.172);
          btn.position.set(0, by, 0.225);
          garmentGroup.add(btn);
        }

        if (isOvershirt) {
          // Tailored Breast Patch Pocket with Contrast Bar-Tack Seam
          const chestPocket = new THREE.Mesh(
            new THREE.BoxGeometry(0.12, 0.14, 0.012),
            fabricMat
          );
          chestPocket.position.set(-0.14, torsoY + 0.11, 0.205);
          chestPocket.rotation.y = -0.22;
          garmentGroup.add(chestPocket);
        } else {
          // Angled Welt Pockets
          for (const side of [-1, 1] as const) {
            const welt = new THREE.Mesh(
              new THREE.BoxGeometry(0.028, 0.145, 0.016),
              trimMat
            );
            welt.position.set(side * 0.165, torsoY - 0.16, 0.188);
            welt.rotation.z = side * 0.36;
            welt.rotation.y = side * 0.24;
            garmentGroup.add(welt);
          }
        }

        // Capsule Set Matching Tailored Striped Trousers
        if (isCapsuleSet) {
          for (const side of [-1, 1] as const) {
            const leg = new THREE.Mesh(
              new THREE.CylinderGeometry(0.132, 0.112, 0.84, 34),
              fabricMat
            );
            leg.position.set(side * 0.14, 0.49, 0);
            leg.rotation.z = side * 0.028;
            leg.castShadow = !isSoftwareGl;
            garmentGroup.add(leg);

            const sideStripe = new THREE.Mesh(
              new THREE.BoxGeometry(0.022, 0.82, 0.022),
              trimMat
            );
            sideStripe.position.set(side * 0.262, 0.49, 0);
            sideStripe.rotation.z = side * 0.028;
            garmentGroup.add(sideStripe);
          }
        }
      } else {
        // Thick Ribbed Crew-Neck Collar for Boxy Tee
        const collar = new THREE.Mesh(
          new THREE.TorusGeometry(0.145, 0.022, 16, 44),
          ribMat
        );
        collar.rotation.x = Math.PI * 0.48;
        collar.position.set(0, torsoY + torsoHeight * 0.45, 0.005);
        collar.scale.set(1.06, 0.82, 1);
        garmentGroup.add(collar);
      }
    }

    scene.add(garmentGroup);

    let transitionActive = false;
    const setPreset = (preset: 'front' | 'back' | 'angle' | 'detail') => {
      if (preset === 'front') {
        _targetPos.set(0, 1.15, 2.55);
        _targetLook.set(0, 1.02, 0);
      } else if (preset === 'back') {
        _targetPos.set(0, 1.18, -2.6);
        _targetLook.set(0, 1.02, 0);
      } else if (preset === 'detail') {
        _targetPos.set(-0.15, 1.18, 0.86);
        _targetLook.set(-0.04, 1.12, 0.14);
      } else {
        _targetPos.set(1.38, 1.24, 2.25);
        _targetLook.set(0, 1.02, 0);
      }
      transitionActive = true;
      requestRender();
    };

    const zoomBy = (factor: number) => {
      const currentTarget = transitionActive ? _targetLook : controls.target;
      const currentPos = transitionActive ? _targetPos : camera.position;
      const offsetX = currentPos.x - currentTarget.x;
      const offsetY = currentPos.y - currentTarget.y;
      const offsetZ = currentPos.z - currentTarget.z;
      const dist = Math.hypot(offsetX, offsetY, offsetZ) || 1;
      const nextDist = THREE.MathUtils.clamp(
        dist * factor,
        controls.minDistance,
        controls.maxDistance
      );
      const scale = nextDist / dist;
      _targetLook.copy(controls.target);
      _targetPos.set(
        currentTarget.x + offsetX * scale,
        currentTarget.y + offsetY * scale,
        currentTarget.z + offsetZ * scale
      );
      transitionActive = true;
      requestRender();
    };

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } catch {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const delta = Math.min(clock.getDelta(), 0.1);

        if (transitionActive) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 6, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 6, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 6, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 6, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 6, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 6, delta);
          if (camera.position.distanceTo(_targetPos) < 0.015) {
            transitionActive = false;
          }
        }

        controls.autoRotate = !isSoftwareGl && autoRotateRef.current && !transitionActive;
        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || transitionActive || (!isSoftwareGl && autoRotateRef.current)) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    const handleControlStart = () => {
      transitionActive = false;
      setHasInteracted(true);
    };
    const handleControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', handleControlChange);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 440;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    sceneRefs.current = {
      fabricMat,
      ribMat,
      trimMat,
      stitchMat,
      hardwareMat,
      crestMat,
      albedoTexture,
      crestTexture,
      hemiLight,
      keyLight,
      rimLight,
      garmentGroup,
      scene,
      camera,
      controls,
      maxAniso,
      setPreset,
      zoomBy,
      requestRender,
    };

    requestRender();

    return () => {
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', handleControlChange);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.dispose();
      envTexture.dispose();
      twillNormal.dispose();
      ribNormal.dispose();
      cottonRoughness.dispose();
      neckLabelTex.dispose();
      shadowTex.dispose();
      sceneRefs.current.albedoTexture?.dispose();
      sceneRefs.current.crestTexture?.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material.dispose();
          }
        }
      });
      renderer.dispose();
    };
    // Rebuild geometry only when category or SKU changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, sku]);

  // Dynamic Color, Cotton Albedo, Theme & Lighting Mood updates without WebGL teardown
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs.fabricMat || !refs.ribMat || !refs.trimMat || !refs.stitchMat || !refs.crestMat || !refs.scene) {
      return;
    }

    const newAlbedo = createCottonAlbedoTexture(primaryHex, weaveType, refs.maxAniso || 4);
    refs.albedoTexture?.dispose();
    refs.albedoTexture = newAlbedo;
    refs.fabricMat.map = newAlbedo;
    refs.fabricMat.needsUpdate = true;

    refs.ribMat.color.set(primaryHex);
    refs.trimMat.color.set(accentHex);
    refs.stitchMat.color.set(accentHex);
    if (refs.hardwareMat) {
      refs.hardwareMat.color.set(
        sku === 'RY-OS-02' ? 0xf8f6f0 : accentHex === '#FFFFFF' ? 0xf4f4f5 : 0xc8102e
      );
    }

    const artMode = category === 'tees' ? 'tee-calligraphy' : 'crest';
    const newCrestTex = createChestArtworkTexture(accentHex, artMode, refs.maxAniso || 1);
    refs.crestTexture?.dispose();
    refs.crestTexture = newCrestTex;
    refs.crestMat.map = newCrestTex;
    refs.crestMat.needsUpdate = true;

    const bgHex = isDark ? 0x161618 : 0xf4f4f5;
    refs.scene.background = new THREE.Color(bgHex);
    refs.scene.fog = new THREE.Fog(bgHex, 5.5, 13);

    if (refs.hemiLight && refs.keyLight && refs.rimLight && refs.scene) {
      if (lightingMood === 'daylight') {
        refs.hemiLight.color.set(0xffffff);
        refs.hemiLight.groundColor.set(0x71717a);
        refs.hemiLight.intensity = 1.15;
        refs.keyLight.color.set(0xfffbeb);
        refs.keyLight.intensity = 2.15;
        refs.rimLight.color.set(0xf0f9ff);
        refs.rimLight.intensity = 0.85;
        refs.scene.environmentIntensity = 1.15;
      } else if (lightingMood === 'gallery') {
        refs.hemiLight.color.set(0xcbd5e1);
        refs.hemiLight.groundColor.set(0x18181b);
        refs.hemiLight.intensity = 0.55;
        refs.keyLight.color.set(0xffedd5);
        refs.keyLight.intensity = 2.05;
        refs.rimLight.color.set(0xfda4af);
        refs.rimLight.intensity = 1.25;
        refs.scene.environmentIntensity = 0.72;
      } else {
        refs.hemiLight.color.set(0xf8fafc);
        refs.hemiLight.groundColor.set(0x3f3f46);
        refs.hemiLight.intensity = 0.85;
        refs.keyLight.color.set(0xfff7ed);
        refs.keyLight.intensity = 1.85;
        refs.rimLight.color.set(0xe0f2fe);
        refs.rimLight.intensity = 1.05;
        refs.scene.environmentIntensity = 0.92;
      }
    }

    if (refs.garmentGroup && bodyProportion) {
      const sx = THREE.MathUtils.clamp(bodyProportion.scaleX, 0.88, 1.18);
      const sy = THREE.MathUtils.clamp(bodyProportion.scaleY, 0.9, 1.1);
      refs.garmentGroup.scale.set(sx, sy, (sx + 1) * 0.5);
    }

    refs.requestRender?.();
  }, [primaryHex, accentHex, isDark, lightingMood, weaveType, category, sku, bodyProportion]);

  useEffect(() => {
    sceneRefs.current.requestRender?.();
  }, [autoRotate]);

  return (
    <div className="relative w-full h-full min-h-[360px] sm:min-h-[450px] rounded-lg overflow-hidden bg-zinc-100 dark:bg-zinc-900">
      <div
        ref={mountRef}
        onPointerDown={() => setHasInteracted(true)}
        onWheel={() => setHasInteracted(true)}
        className="w-full h-full min-h-[360px] sm:min-h-[450px] cursor-grab active:cursor-grabbing select-none touch-none"
        aria-label={`عرض ثلاثي الأبعاد عالي الدقة لـ ${productName}`}
      />

      {/* Interactive Gesture Onboarding Indicator */}
      <div
        className={`absolute top-3 right-3 px-3 py-1.5 rounded-md bg-black/80 text-white text-xs font-medium pointer-events-none flex items-center gap-2 transition-opacity duration-300 ${
          hasInteracted ? 'opacity-80' : 'opacity-100'
        }`}
      >
        <Move3d className="w-3.5 h-3.5 text-[#C8102E] shrink-0" />
        <span>
          {hasInteracted
            ? 'مجسم 3D بخامة القطن المصري · اسحب للتدوير أو زووم للتفاصيل'
            : 'اسحب بإصبع للتدوير 360° · قرّب بإصبعين لفحص نسيج القطن'}
        </span>
      </div>

      {!hasInteracted && (
        <div
          aria-hidden="true"
          className="absolute top-12 right-3 px-2.5 py-1 rounded bg-white/95 dark:bg-zinc-950/95 border border-zinc-200 dark:border-zinc-700 text-[11px] font-semibold text-[#111111] dark:text-zinc-100 inline-flex items-center gap-1.5 pointer-events-none shadow-sm"
        >
          <Hand className="w-3.5 h-3.5 text-[#C8102E]" />
          <span>تفاعلي: تدوير + Pinch Zoom</span>
        </div>
      )}

      {/* Collapsible Bottom Control Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 max-w-[96%]">
        <button
          type="button"
          onClick={() => setHudCollapsed((c) => !c)}
          className="px-3 py-1 rounded-t-md bg-white/95 dark:bg-zinc-950/95 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 inline-flex items-center gap-1 cursor-pointer"
        >
          <span>{hudCollapsed ? 'إظهار التحكم' : 'إخفاء التحكم'}</span>
          {hudCollapsed ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>

        {!hudCollapsed && (
          <div className="bg-white/95 dark:bg-zinc-950/95 border border-zinc-200 dark:border-zinc-700 rounded-lg px-2.5 py-2 shadow-lg flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setHasInteracted(true);
                sceneRefs.current.setPreset?.('front');
              }}
              className="px-2.5 py-1.5 text-xs font-medium rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-[#C8102E] hover:text-white text-[#111111] dark:text-zinc-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              الأمام
            </button>
            <button
              type="button"
              onClick={() => {
                setHasInteracted(true);
                sceneRefs.current.setPreset?.('angle');
              }}
              className="px-2.5 py-1.5 text-xs font-medium rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-[#C8102E] hover:text-white text-[#111111] dark:text-zinc-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              زاوية 3/4
            </button>
            <button
              type="button"
              onClick={() => {
                setHasInteracted(true);
                sceneRefs.current.setPreset?.('back');
              }}
              className="px-2.5 py-1.5 text-xs font-medium rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-[#C8102E] hover:text-white text-[#111111] dark:text-zinc-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              الخلف
            </button>
            <button
              type="button"
              onClick={() => {
                setHasInteracted(true);
                setAutoRotate(false);
                sceneRefs.current.setPreset?.('detail');
              }}
              className="px-2.5 py-1.5 text-xs font-medium rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-[#C8102E] hover:text-white text-[#111111] dark:text-zinc-100 inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ZoomIn className="w-3.5 h-3.5 text-[#C8102E]" />
              <span>فحص القطن</span>
            </button>

            <span className="w-px h-5 bg-zinc-200 dark:bg-zinc-700 mx-0.5" aria-hidden="true" />

            <button
              type="button"
              onClick={() => {
                setHasInteracted(true);
                sceneRefs.current.zoomBy?.(0.76);
              }}
              aria-label="تكبير التفاصيل"
              title="تكبير (Zoom In)"
              className="p-1.5 rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-[#C8102E] hover:text-white text-[#111111] dark:text-zinc-100 transition-colors cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setHasInteracted(true);
                sceneRefs.current.zoomBy?.(1.3);
              }}
              aria-label="تصغير العرض"
              title="تصغير (Zoom Out)"
              className="p-1.5 rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-[#C8102E] hover:text-white text-[#111111] dark:text-zinc-100 transition-colors cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>

            <span className="w-px h-5 bg-zinc-200 dark:bg-zinc-700 mx-0.5" aria-hidden="true" />

            <button
              type="button"
              onClick={() => {
                setHasInteracted(true);
                setLightingMood((m) =>
                  m === 'studio' ? 'daylight' : m === 'daylight' ? 'gallery' : 'studio'
                );
              }}
              title="تبديل الإضاءة المحيطية"
              className="px-2.5 py-1.5 text-xs font-medium rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-[#C8102E] hover:text-white text-[#111111] dark:text-zinc-100 inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sun className="w-3.5 h-3.5 text-[#C8102E]" />
              <span>
                {lightingMood === 'studio'
                  ? 'إضاءة استوديو'
                  : lightingMood === 'daylight'
                    ? 'ضوء نهاري'
                    : 'إضاءة معرض'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setHasInteracted(true);
                setAutoRotate((r) => !r);
              }}
              className={`px-2.5 py-1.5 text-xs font-medium rounded inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                autoRotate
                  ? 'bg-[#C8102E] text-white'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-[#111111] dark:text-zinc-100'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>{autoRotate ? 'دوران تلقائي' : 'يدوي'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setHasInteracted(true);
                setAutoRotate(false);
                sceneRefs.current.setPreset?.('angle');
              }}
              aria-label="إعادة ضبط الكاميرا"
              className="p-1.5 rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
