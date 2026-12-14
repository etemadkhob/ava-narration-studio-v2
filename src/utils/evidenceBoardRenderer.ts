import type {
  DocumentaryAnnotationMode,
  DocumentaryScene,
  DocumentarySurfaceId,
  DocumentaryVisualMotif,
  UiLanguage,
} from '../types/narration';

export const HD_WIDTH = 1920;
export const HD_HEIGHT = 1080;
const RED_INK = '#d0312d';

interface SurfacePalette {
  bg: string;
  bgSecondary: string;
  spotlight: string;
  gridColor: string;
  cardBg: string;
  cardBorder: string;
  cardText: string;
  cardMuted: string;
  isDark: boolean;
}

const SURFACE_PALETTES: Record<DocumentarySurfaceId, SurfacePalette> = {
  'map-board': {
    bg: '#c7b89e',
    bgSecondary: '#98866c',
    spotlight: 'rgba(255, 244, 222, 0.24)',
    gridColor: 'rgba(54, 42, 30, 0.14)',
    cardBg: '#fbf7ee',
    cardBorder: '#b2a189',
    cardText: '#191614',
    cardMuted: '#4e453c',
    isDark: false,
  },
  'paper-press': {
    bg: '#e2d7c5',
    bgSecondary: '#bfb29c',
    spotlight: 'rgba(255, 250, 240, 0.28)',
    gridColor: 'rgba(36, 30, 24, 0.12)',
    cardBg: '#fcf9f2',
    cardBorder: '#beb09a',
    cardText: '#141210',
    cardMuted: '#4a4138',
    isDark: false,
  },
  'scrapbook-dossier': {
    bg: '#cbb99e',
    bgSecondary: '#9c8669',
    spotlight: 'rgba(255, 242, 214, 0.26)',
    gridColor: 'rgba(56, 42, 28, 0.12)',
    cardBg: '#f6efe2',
    cardBorder: '#ad9778',
    cardText: '#1d1713',
    cardMuted: '#534639',
    isDark: false,
  },
  'chalk-case': {
    bg: '#161d22',
    bgSecondary: '#0b0f13',
    spotlight: 'rgba(195, 224, 245, 0.12)',
    gridColor: 'rgba(220, 232, 238, 0.08)',
    cardBg: '#f4efe6',
    cardBorder: '#384650',
    cardText: '#17171a',
    cardMuted: '#4a4a52',
    isDark: true,
  },
  'digital-coda': {
    bg: '#0b1016',
    bgSecondary: '#05070b',
    spotlight: 'rgba(208, 49, 45, 0.12)',
    gridColor: 'rgba(208, 49, 45, 0.13)',
    cardBg: '#141a23',
    cardBorder: '#2a3545',
    cardText: '#f5f7fa',
    cardMuted: '#a1a9b8',
    isDark: true,
  },
  'museum-exhibit': {
    bg: '#132418',
    bgSecondary: '#09120b',
    spotlight: 'rgba(220, 169, 89, 0.18)',
    gridColor: 'rgba(220, 169, 89, 0.11)',
    cardBg: '#f9f3e7',
    cardBorder: '#c9a25e',
    cardText: '#1b241d',
    cardMuted: '#4c5247',
    isDark: true,
  },
  'noir-cinema': {
    bg: '#141416',
    bgSecondary: '#050507',
    spotlight: 'rgba(255, 255, 255, 0.11)',
    gridColor: 'rgba(255, 255, 255, 0.06)',
    cardBg: '#1b1c20',
    cardBorder: '#3c3e45',
    cardText: '#f4f4f5',
    cardMuted: '#a8aab2',
    isDark: true,
  },
  'editorial-magazine': {
    bg: '#f7f2ea',
    bgSecondary: '#ebe1d3',
    spotlight: 'rgba(255, 255, 255, 0.45)',
    gridColor: 'rgba(30, 56, 35, 0.08)',
    cardBg: '#ffffff',
    cardBorder: '#d6cbb9',
    cardText: '#162018',
    cardMuted: '#4c554d',
    isDark: false,
  },
};

function isRtlText(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

let cachedGrainCanvas: HTMLCanvasElement | null = null;
function getFilmGrainCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedGrainCanvas) return cachedGrainCanvas;
  const size = 256;
  const grain = document.createElement('canvas');
  grain.width = size;
  grain.height = size;
  const gctx = grain.getContext('2d');
  if (!gctx) return null;
  const img = gctx.createImageData(size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.floor(Math.random() * 255);
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = 20;
  }
  gctx.putImageData(img, 0, 0);
  cachedGrainCanvas = grain;
  return grain;
}

function drawFilmGrainAndVignette(ctx: CanvasRenderingContext2D, vignetteStrength = 0.42) {
  const grain = getFilmGrainCanvas();
  if (grain) {
    ctx.save();
    ctx.globalAlpha = 0.32;
    const pat = ctx.createPattern(grain, 'repeat');
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);
    }
    ctx.restore();
  }
  const vig = ctx.createRadialGradient(
    HD_WIDTH * 0.5,
    HD_HEIGHT * 0.48,
    HD_HEIGHT * 0.32,
    HD_WIDTH * 0.5,
    HD_HEIGHT * 0.5,
    HD_WIDTH * 0.68
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, `rgba(6,5,4,${vignetteStrength})`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);
}

interface WrappedLine {
  text: string;
  width: number;
}

function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): WrappedLine[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: WrappedLine[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push({ text: current, width: ctx.measureText(current).width });
      current = word;
    }
  }
  if (current) lines.push({ text: current, width: ctx.measureText(current).width });
  return lines;
}

interface TextRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function findPhraseRectInWrappedLines(
  ctx: CanvasRenderingContext2D,
  lines: WrappedLine[],
  phrase: string | undefined,
  anchorX: number,
  startY: number,
  lineHeight: number,
  isRtl: boolean
): TextRect | null {
  const target = (phrase ?? '').trim();
  if (!target || lines.length === 0) return null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].text;
    const matchIdx = line.toLowerCase().indexOf(target.toLowerCase());
    if (matchIdx !== -1) {
      const before = line.slice(0, matchIdx);
      const matched = line.slice(matchIdx, matchIdx + target.length);
      const beforeW = ctx.measureText(before).width;
      const matchW = Math.max(36, ctx.measureText(matched).width);
      const y = startY + i * lineHeight;
      if (isRtl) {
        return { x: anchorX - beforeW - matchW, y: y - lineHeight * 0.72, w: matchW, h: lineHeight * 0.9 };
      }
      return { x: anchorX + beforeW, y: y - lineHeight * 0.72, w: matchW, h: lineHeight * 0.9 };
    }
  }

  const firstWord = target.split(/\s+/)[0];
  if (firstWord && firstWord.length >= 2) {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].text;
      const idx = line.toLowerCase().indexOf(firstWord.toLowerCase());
      if (idx !== -1) {
        const before = line.slice(0, idx);
        const matched = line.slice(idx, idx + firstWord.length);
        const beforeW = ctx.measureText(before).width;
        const matchW = Math.max(36, ctx.measureText(matched).width);
        const y = startY + i * lineHeight;
        if (isRtl) {
          return { x: anchorX - beforeW - matchW, y: y - lineHeight * 0.72, w: matchW, h: lineHeight * 0.9 };
        }
        return { x: anchorX + beforeW, y: y - lineHeight * 0.72, w: matchW, h: lineHeight * 0.9 };
      }
    }
  }
  return null;
}

function drawRedInkAnnotation(
  ctx: CanvasRenderingContext2D,
  rect: TextRect,
  mode: DocumentaryAnnotationMode,
  progress: number
) {
  if (mode === 'none' || progress <= 0.02) return;
  const p = easeOutCubic(progress);
  ctx.save();
  ctx.strokeStyle = RED_INK;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (mode === 'underline') {
    const baseY = rect.y + rect.h + 4;
    const drawW = rect.w * p;
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = RED_INK;
    ctx.fillRect(rect.x - 6, rect.y + 4, drawW + 12, rect.h - 2);
    ctx.globalAlpha = 0.94;
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(rect.x - 4, baseY);
    ctx.quadraticCurveTo(rect.x + drawW * 0.48, baseY + 3.5, rect.x + drawW + 5, baseY - 1.5);
    ctx.stroke();
    if (p > 0.45) {
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(rect.x + 2, baseY + 5);
      ctx.lineTo(rect.x + drawW * 0.94, baseY + 4);
      ctx.stroke();
    }
  } else if (mode === 'circle') {
    const cx = rect.x + rect.w * 0.5;
    const cy = rect.y + rect.h * 0.52;
    const rx = Math.max(40, rect.w * 0.5 + 18);
    const ry = Math.max(24, rect.h * 0.56 + 11);
    ctx.globalAlpha = 0.92;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    const steps = 48;
    const maxStep = Math.floor(steps * p);
    for (let s = 0; s <= maxStep; s++) {
      const a = -Math.PI * 0.6 + (s / steps) * Math.PI * 2.15;
      const wobble = 1 + Math.sin(s * 0.72) * 0.045;
      const px = cx + Math.cos(a) * rx * wobble;
      const py = cy + Math.sin(a) * ry * wobble;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawPushPin(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(5, 9, 14, 12, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9ca3af';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(3, 8);
  ctx.stroke();
  ctx.fillStyle = '#a16207';
  ctx.beginPath();
  ctx.arc(0, 1, 15, 0, Math.PI * 2);
  ctx.fill();
  const grad = ctx.createRadialGradient(-5, -5, 2, 0, 0, 14);
  grad.addColorStop(0, '#ff8580');
  grad.addColorStop(0.5, RED_INK);
  grad.addColorStop(1, '#660e0c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.beginPath();
  ctx.arc(-4.5, -4.5, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMaskingTape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  angleRad: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  ctx.fillStyle = 'rgba(236, 224, 192, 0.68)';
  ctx.strokeStyle = 'rgba(180, 166, 132, 0.35)';
  ctx.lineWidth = 1;
  ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
  ctx.strokeRect(-w * 0.5, -h * 0.5, w, h);
  ctx.restore();
}

function drawRedYarnString(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  progress: number
) {
  if (progress <= 0.05) return;
  const p = easeOutCubic(progress);
  const targetX = x1 + (x2 - x1) * p;
  const targetY = y1 + (y2 - y1) * p;
  const midX = (x1 + targetX) * 0.5;
  const sag = Math.min(120, Math.hypot(targetX - x1, targetY - y1) * 0.2);
  const midY = (y1 + targetY) * 0.5 + sag;

  ctx.save();
  ctx.strokeStyle = 'rgba(0,0,0,0.34)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x1 + 3, y1 + 10);
  ctx.quadraticCurveTo(midX + 4, midY + 14, targetX + 3, targetY + 10);
  ctx.stroke();

  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(midX, midY, targetX, targetY);
  ctx.stroke();

  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([7, 9]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(midX, midY, targetX, targetY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

const filteredPhotoCache = new Map<string, HTMLCanvasElement>();

function getFilteredPhotoSource(
  img: HTMLImageElement,
  filterCss: string
): CanvasImageSource {
  if (!filterCss || filterCss === 'none' || typeof document === 'undefined') {
    return img;
  }
  const key = `${img.src}::${filterCss}`;
  const existing = filteredPhotoCache.get(key);
  if (existing) return existing;

  const maxDim = 1440;
  const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || 640) * ratio));
  const h = Math.max(1, Math.round((img.naturalHeight || 360) * ratio));
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');
  if (!octx) return img;
  octx.filter = filterCss;
  octx.drawImage(img, 0, 0, w, h);
  octx.filter = 'none';
  if (filteredPhotoCache.size > 40) {
    const firstKey = filteredPhotoCache.keys().next().value;
    if (firstKey !== undefined) filteredPhotoCache.delete(firstKey);
  }
  filteredPhotoCache.set(key, off);
  return off;
}

function drawCoverPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  filterCss: string,
  kenBurnsZoom = 1
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const src = getFilteredPhotoSource(img, filterCss);
  const finalScale = Math.max(w / img.naturalWidth, h / img.naturalHeight) * kenBurnsZoom;
  const dw = img.naturalWidth * finalScale;
  const dh = img.naturalHeight * finalScale;
  ctx.drawImage(src, x + (w - dw) * 0.5, y + (h - dh) * 0.5, dw, dh);
  const printVig = ctx.createRadialGradient(
    x + w * 0.5,
    y + h * 0.45,
    Math.min(w, h) * 0.25,
    x + w * 0.5,
    y + h * 0.5,
    Math.max(w, h) * 0.72
  );
  printVig.addColorStop(0, 'rgba(0,0,0,0)');
  printVig.addColorStop(1, 'rgba(12,10,8,0.28)');
  ctx.fillStyle = printVig;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

function drawSurfaceBackdrop(
  ctx: CanvasRenderingContext2D,
  surface: DocumentarySurfaceId,
  palette: SurfacePalette,
  timePhase: number
) {
  const grad = ctx.createRadialGradient(
    HD_WIDTH * 0.48,
    HD_HEIGHT * 0.4,
    100,
    HD_WIDTH * 0.5,
    HD_HEIGHT * 0.5,
    HD_WIDTH * 0.8
  );
  grad.addColorStop(0, palette.bg);
  grad.addColorStop(1, palette.bgSecondary);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);

  const spot = ctx.createRadialGradient(HD_WIDTH * 0.5, 120, 40, HD_WIDTH * 0.5, 420, 820);
  spot.addColorStop(0, palette.spotlight);
  spot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);

  ctx.save();
  ctx.strokeStyle = palette.gridColor;
  ctx.lineWidth = 1.4;
  if (surface === 'map-board' || surface === 'chalk-case') {
    const step = 120;
    for (let x = 0; x <= HD_WIDTH; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, HD_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= HD_HEIGHT; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(HD_WIDTH, y);
      ctx.stroke();
    }
    ctx.globalAlpha = palette.isDark ? 0.16 : 0.22;
    for (let r = 1; r <= 5; r++) {
      ctx.beginPath();
      ctx.ellipse(
        HD_WIDTH * 0.62,
        HD_HEIGHT * 0.54,
        180 * r + Math.sin(timePhase * 0.6 + r) * 10,
        115 * r,
        0.24,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }
  } else if (surface === 'paper-press' || surface === 'scrapbook-dossier') {
    const cols = 6;
    const colW = HD_WIDTH / cols;
    for (let i = 1; i < cols; i++) {
      ctx.beginPath();
      ctx.moveTo(i * colW, 48);
      ctx.lineTo(i * colW, 1032);
      ctx.stroke();
    }
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 42, 1836, 996);
  } else if (surface === 'digital-coda') {
    const step = 96;
    for (let x = 0; x <= HD_WIDTH; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, HD_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= HD_HEIGHT; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(HD_WIDTH, y);
      ctx.stroke();
    }
  } else if (surface === 'museum-exhibit') {
    ctx.strokeStyle = 'rgba(220, 169, 89, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, 1824, 984);
    ctx.lineWidth = 1;
    ctx.strokeRect(64, 64, 1792, 952);
  } else if (surface === 'noir-cinema') {
    ctx.fillStyle = '#030304';
    ctx.fillRect(0, 0, HD_WIDTH, 76);
    ctx.fillRect(0, HD_HEIGHT - 76, HD_WIDTH, 76);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    for (let sx = 120; sx < HD_WIDTH - 80; sx += 160) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(sx, 26, 48, 22);
      ctx.fillRect(sx, HD_HEIGHT - 48, 48, 22);
    }
  } else if (surface === 'editorial-magazine') {
    ctx.fillStyle = '#1e3823';
    ctx.fillRect(0, 0, HD_WIDTH, 14);
    const cols = 12;
    const colW = (HD_WIDTH - 160) / cols;
    for (let i = 0; i <= cols; i++) {
      ctx.beginPath();
      ctx.moveTo(80 + i * colW, 48);
      ctx.lineTo(80 + i * colW, HD_HEIGHT - 48);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawFallbackProceduralMotif(
  ctx: CanvasRenderingContext2D,
  motif: DocumentaryVisualMotif,
  x: number,
  y: number,
  w: number,
  h: number,
  scene: DocumentaryScene,
  progress: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const bg = ctx.createLinearGradient(x, y, x, y + h);
  if (motif === 'radar-uap' || motif === 'evidence-network' || motif === 'blueprint-grid') {
    bg.addColorStop(0, '#0d1822');
    bg.addColorStop(1, '#152536');
  } else if (motif === 'newspaper-clip') {
    bg.addColorStop(0, '#ede5d5');
    bg.addColorStop(1, '#d7cbb5');
  } else if (motif === 'world-map') {
    bg.addColorStop(0, '#182b24');
    bg.addColorStop(1, '#0e1b16');
  } else {
    bg.addColorStop(0, '#272018');
    bg.addColorStop(1, '#14100c');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);

  const cx = x + w * 0.5;
  const cy = y + h * 0.5;

  if (motif === 'radar-uap') {
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.35)';
    ctx.lineWidth = 2;
    for (let r = 1; r <= 4; r++) {
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(w, h) * 0.11 * r, 0, Math.PI * 2);
      ctx.stroke();
    }
    const angle = progress * Math.PI * 2.2 - 0.6;
    ctx.strokeStyle = 'rgba(134, 239, 172, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * w * 0.42, cy + Math.sin(angle) * w * 0.42);
    ctx.stroke();
    ctx.fillStyle = RED_INK;
    ctx.beginPath();
    ctx.arc(x + w * 0.66, y + h * 0.36, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (motif === 'world-map') {
    ctx.strokeStyle = 'rgba(220, 169, 89, 0.24)';
    ctx.lineWidth = 1.4;
    for (let lat = -2; lat <= 2; lat++) {
      ctx.beginPath();
      ctx.moveTo(x, cy + lat * (h * 0.14));
      ctx.bezierCurveTo(x + w * 0.3, cy + lat * (h * 0.11), x + w * 0.7, cy + lat * (h * 0.17), x + w, cy + lat * (h * 0.14));
      ctx.stroke();
    }
    for (let lon = -3; lon <= 3; lon++) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.abs(lon) * w * 0.12 + 24, h * 0.44, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    const p1x = x + w * 0.28;
    const p1y = y + h * 0.56;
    const p2x = x + w * 0.72;
    const p2y = y + h * 0.38;
    ctx.strokeStyle = RED_INK;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(p1x, p1y);
    ctx.quadraticCurveTo(cx, y + h * 0.16, p2x, p2y);
    ctx.stroke();
    ctx.setLineDash([]);
    [
      [p1x, p1y],
      [p2x, p2y],
    ].forEach(([px, py]) => {
      ctx.fillStyle = RED_INK;
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (motif === 'evidence-network' || motif === 'timeline-graph') {
    const nodes = [
      [x + w * 0.22, y + h * 0.3],
      [x + w * 0.48, y + h * 0.22],
      [x + w * 0.76, y + h * 0.36],
      [x + w * 0.34, y + h * 0.68],
      [x + w * 0.68, y + h * 0.72],
    ];
    ctx.strokeStyle = 'rgba(208, 49, 45, 0.72)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < nodes.length; i++) {
      const next = nodes[(i + 1) % nodes.length];
      ctx.beginPath();
      ctx.moveTo(nodes[i][0], nodes[i][1]);
      ctx.lineTo(next[0], next[1]);
      ctx.stroke();
    }
    nodes.forEach(([nx, ny], idx) => {
      ctx.fillStyle = idx === Math.floor(progress * nodes.length) % nodes.length ? RED_INK : '#e2e8f0';
      ctx.beginPath();
      ctx.arc(nx, ny, 9, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (motif === 'newspaper-clip') {
    ctx.fillStyle = '#292420';
    ctx.fillRect(x + 28, y + 26, w - 56, 32);
    ctx.fillStyle = '#f5efe2';
    ctx.font = '800 18px "JetBrains Mono", monospace';
    ctx.fillText((scene.yearLabel || 'DAILY ARCHIVE').toUpperCase(), x + 42, y + 48);
    ctx.fillStyle = 'rgba(41, 36, 32, 0.18)';
    for (let r = 0; r < 6; r++) {
      ctx.fillRect(x + 28, y + 84 + r * 26, (w - 84) * (r % 2 === 0 ? 1 : 0.82), 14);
    }
    ctx.fillStyle = 'rgba(208, 49, 45, 0.25)';
    ctx.fillRect(x + 28, y + 134, w * 0.62, 22);
  } else {
    ctx.strokeStyle = 'rgba(218, 198, 162, 0.14)';
    ctx.lineWidth = 1;
    const gridStep = 44;
    for (let gx = x; gx <= x + w; gx += gridStep) {
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + h);
      ctx.stroke();
    }
    for (let gy = y; gy <= y + h; gy += gridStep) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(208, 49, 45, 0.38)';
    ctx.lineWidth = 1.8;
    for (let r = 1; r <= 3; r++) {
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(w, h) * 0.14 * r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(245, 224, 186, 0.55)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    const samples = 42;
    for (let s = 0; s <= samples; s++) {
      const px = x + (w * s) / samples;
      const envelope = Math.sin((s / samples) * Math.PI);
      const py =
        cy + Math.sin(s * 0.65 + progress * 6 + scene.order) * Math.min(h * 0.16, 48) * envelope;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = RED_INK;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(scene.order) * w * 0.18, cy - h * 0.08, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = motif === 'newspaper-clip' ? '#292420' : '#e7dcc8';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    (scene.locationName || scene.monoTag || 'ARCHIVAL EXHIBIT').toUpperCase().slice(0, 28),
    cx,
    y + h - 26
  );
  ctx.textAlign = 'left';
  ctx.restore();
}

function getSceneRealImage(
  scene: DocumentaryScene,
  images?: Map<string, HTMLImageElement>
): HTMLImageElement | undefined {
  if (!images) return undefined;
  const lookupOrder = [
    scene.customImageUrl,
    scene.resolvedImageUrl,
    ...(scene.availablePhotoUrls?.map((p) => p.proxyUrl) ?? []),
  ];
  for (const key of lookupOrder) {
    if (!key) continue;
    const img = images.get(key);
    if (img && img.complete && img.naturalWidth > 0) return img;
  }
  return undefined;
}

function drawPinnedPhotoCard(
  ctx: CanvasRenderingContext2D,
  scene: DocumentaryScene,
  cardX: number,
  cardY: number,
  cardW: number,
  cardH: number,
  angleDeg: number,
  realImg: HTMLImageElement | undefined,
  surface: DocumentarySurfaceId,
  progress: number,
  useTape = false
): { pinX: number; pinY: number } {
  ctx.save();
  const cx = cardX + cardW * 0.5;
  const cy = cardY + cardH * 0.5;
  ctx.translate(cx, cy);
  ctx.rotate((angleDeg * Math.PI) / 180);

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.44)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetX = 12;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = '#f6f1e6';
  ctx.fillRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH);
  ctx.restore();

  ctx.strokeStyle = '#c4b6a0';
  ctx.lineWidth = 2;
  ctx.strokeRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH);

  const pad = 22;
  const bottomStrip = 68;
  const imgX = -cardW * 0.5 + pad;
  const imgY = -cardH * 0.5 + pad;
  const imgW = cardW - 44;
  const imgH = cardH - pad - bottomStrip;

  if (realImg) {
    drawCoverPhoto(
      ctx,
      realImg,
      imgX,
      imgY,
      imgW,
      imgH,
      surface === 'scrapbook-dossier'
        ? 'contrast(1.08) sepia(0.14) saturate(0.95)'
        : 'contrast(1.06) saturate(1.02)',
      1 + progress * 0.05
    );
  } else {
    drawFallbackProceduralMotif(ctx, scene.visualMotif, imgX, imgY, imgW, imgH, scene, progress);
  }

  ctx.fillStyle = '#292420';
  ctx.font = '700 17px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText((scene.monoTag || 'EXHIBIT').toUpperCase().slice(0, 24), imgX + 4, imgY + imgH + 40);

  if (scene.photoCredit && realImg) {
    ctx.fillStyle = '#5c5347';
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(scene.photoCredit.toUpperCase().slice(0, 24), imgX + imgW - 4, imgY + imgH + 40);
    ctx.textAlign = 'left';
  }

  if (useTape) {
    drawMaskingTape(ctx, -cardW * 0.36, -cardH * 0.46, 84, 24, -0.45);
    drawMaskingTape(ctx, cardW * 0.36, -cardH * 0.46, 84, 24, 0.48);
  }

  const localPinX = 0;
  const localPinY = -cardH * 0.46;
  drawPushPin(ctx, localPinX, localPinY, 1.05);

  const rad = (angleDeg * Math.PI) / 180;
  const pinX = cx + localPinX * Math.cos(rad) - localPinY * Math.sin(rad);
  const pinY = cy + localPinX * Math.sin(rad) + localPinY * Math.cos(rad);
  ctx.restore();
  return { pinX, pinY };
}

function drawDossierTypographyCard(
  ctx: CanvasRenderingContext2D,
  scene: DocumentaryScene,
  uiLang: UiLanguage,
  palette: SurfacePalette,
  docX: number,
  docY: number,
  docW: number,
  docH: number,
  docAngle: number,
  progress: number,
  pinOnTop = true
): { pinX: number; pinY: number } {
  ctx.save();
  const docCx = docX + docW * 0.5;
  const docCy = docY + docH * 0.5;
  ctx.translate(docCx, docCy);
  ctx.rotate((docAngle * Math.PI) / 180);

  ctx.save();
  ctx.shadowColor = palette.isDark ? 'rgba(0,0,0,0.58)' : 'rgba(24,18,12,0.26)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetX = 12;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = palette.cardBg;
  ctx.fillRect(-docW * 0.5, -docH * 0.5, docW, docH);
  ctx.restore();

  ctx.strokeStyle = palette.cardBorder;
  ctx.lineWidth = 2;
  ctx.strokeRect(-docW * 0.5, -docH * 0.5, docW, docH);

  const localLeft = -docW * 0.5 + 54;
  const localRight = docW * 0.5 - 54;
  const localTop = -docH * 0.5 + 50;

  ctx.fillStyle = RED_INK;
  ctx.font = '700 19px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(
    `${scene.yearLabel ? `${scene.yearLabel} · ` : ''}${scene.monoTag || 'CASE FILE'}`
      .toUpperCase()
      .slice(0, 38),
    localLeft,
    localTop + 18
  );

  if (scene.locationName) {
    ctx.fillStyle = palette.cardMuted;
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`⌖ ${scene.locationName.toUpperCase().slice(0, 22)}`, localRight, localTop + 18);
    ctx.textAlign = 'left';
  }

  ctx.fillStyle = palette.isDark ? 'rgba(255,255,255,0.14)' : 'rgba(28,25,23,0.14)';
  ctx.fillRect(localLeft, localTop + 34, docW - 108, 2);

  const headline = uiLang === 'fa' ? scene.headlineFa : scene.headlineEn;
  const headRtl = isRtlText(headline);
  ctx.direction = headRtl ? 'rtl' : 'ltr';
  ctx.textAlign = headRtl ? 'right' : 'left';
  ctx.font = headRtl
    ? '800 48px "Vazirmatn", sans-serif'
    : '800 46px "Plus Jakarta Sans", sans-serif';
  const headAnchorX = headRtl ? localRight : localLeft;
  const headLines = wrapTextLines(ctx, headline, docW - 116).slice(0, 2);
  let cursorY = localTop + 104;
  headLines.forEach((line) => {
    if (scene.beatType === 'TITLE_GLITCH') {
      ctx.fillStyle = 'rgba(208, 49, 45, 0.78)';
      ctx.fillText(line.text, headAnchorX + 4, cursorY - 2);
    }
    ctx.fillStyle = palette.cardText;
    ctx.fillText(line.text, headAnchorX, cursorY);
    cursorY += 66;
  });

  const subline = uiLang === 'fa' ? scene.sublineFa : scene.sublineEn;
  const subRtl = isRtlText(subline);
  ctx.direction = subRtl ? 'rtl' : 'ltr';
  ctx.textAlign = subRtl ? 'right' : 'left';
  ctx.font = subRtl
    ? '500 30px "Vazirmatn", sans-serif'
    : '500 29px "Plus Jakarta Sans", sans-serif';
  const subAnchorX = subRtl ? localRight : localLeft;
  const subLineHeight = 52;
  const subStartY = cursorY + 24;
  const subLines = wrapTextLines(ctx, subline, docW - 116).slice(0, 4);

  const targetRect = findPhraseRectInWrappedLines(
    ctx,
    subLines,
    scene.highlightPhrase,
    subAnchorX,
    subStartY,
    subLineHeight,
    subRtl
  );
  if (targetRect && scene.annotationMode !== 'none') {
    const annProgress = clamp01((progress - 0.14) * 1.9);
    drawRedInkAnnotation(ctx, targetRect, scene.annotationMode, annProgress);
  }

  ctx.fillStyle = palette.cardMuted;
  subLines.forEach((line, idx) => {
    ctx.fillText(line.text, subAnchorX, subStartY + idx * subLineHeight);
  });
  ctx.direction = 'ltr';

  if (scene.stampText && scene.stampText.trim()) {
    ctx.save();
    ctx.translate(docW * 0.25, docH * 0.35);
    ctx.rotate(-0.19);
    ctx.strokeStyle = RED_INK;
    ctx.fillStyle = RED_INK;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 4;
    const label = scene.stampText.toUpperCase().slice(0, 18);
    ctx.font = '800 21px "JetBrains Mono", monospace';
    const tw = ctx.measureText(label).width;
    ctx.strokeRect(-tw * 0.5 - 16, -21, tw + 32, 40);
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, 7);
    ctx.restore();
  }

  const docPinY = -docH * 0.47;
  if (pinOnTop) drawPushPin(ctx, 0, docPinY, 1);
  const docPinRad = (docAngle * Math.PI) / 180;
  const pinX = docCx - docPinY * Math.sin(docPinRad);
  const pinY = docCy + docPinY * Math.cos(docPinRad);
  ctx.restore();
  return { pinX, pinY };
}

function drawCinematicFullBleedBeat(
  ctx: CanvasRenderingContext2D,
  scene: DocumentaryScene,
  realImg: HTMLImageElement,
  surface: DocumentarySurfaceId,
  uiLang: UiLanguage,
  progress: number
) {
  const palette = SURFACE_PALETTES[surface] ?? SURFACE_PALETTES['map-board'];
  const zoom = 1.02 + progress * 0.08;
  const panOffset = (scene.order % 2 === 0 ? -24 : 24) * (progress - 0.5);

  ctx.save();
  ctx.translate(panOffset, 0);
  drawCoverPhoto(
    ctx,
    realImg,
    -40,
    -20,
    2000,
    1120,
    surface === 'chalk-case'
      ? 'contrast(1.14) brightness(0.68) saturate(0.88)'
      : surface === 'scrapbook-dossier'
        ? 'contrast(1.08) brightness(0.74) sepia(0.12)'
        : 'contrast(1.06) brightness(0.76) saturate(1.02)',
    zoom
  );
  ctx.restore();

  const scrim = ctx.createLinearGradient(0, 0, 0, HD_HEIGHT);
  scrim.addColorStop(0, 'rgba(8, 10, 14, 0.52)');
  scrim.addColorStop(0.45, 'rgba(8, 10, 14, 0.22)');
  scrim.addColorStop(1, 'rgba(8, 10, 14, 0.92)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);

  ctx.fillStyle = RED_INK;
  ctx.fillRect(96, 74, 14, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(
    `${scene.yearLabel ? `${scene.yearLabel} // ` : ''}${scene.monoTag || 'ARCHIVE'}`.toUpperCase(),
    126,
    99
  );
  if (scene.locationName) {
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.textAlign = 'right';
    ctx.fillText(`LOC: ${scene.locationName.toUpperCase()}`, 1824, 99);
    ctx.textAlign = 'left';
  }

  const isEven = scene.order % 2 === 0;
  const { pinX, pinY } = drawPinnedPhotoCard(
    ctx,
    scene,
    isEven ? 120 : 1260,
    160 + (1 - easeOutCubic(Math.min(1, progress * 3))) * 35,
    540,
    440,
    isEven ? -2.4 : 2.6,
    realImg,
    surface,
    progress,
    true
  );

  const mapX = isEven ? 1680 : 240;
  const mapY = 230;
  drawPushPin(ctx, mapX, mapY, 0.95);
  drawRedYarnString(ctx, pinX, pinY, mapX, mapY, progress * 2.2 + 0.35);

  const headline = uiLang === 'fa' ? scene.headlineFa : scene.headlineEn;
  const subline = uiLang === 'fa' ? scene.sublineFa : scene.sublineEn;
  const headRtl = isRtlText(headline);
  const subRtl = isRtlText(subline);

  const boxW = 920;
  const boxX = isEven ? 890 : 110;
  const boxY = 665;
  ctx.save();
  ctx.fillStyle = palette.cardBg;
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 32;
  ctx.fillRect(boxX, boxY, boxW, 290);
  ctx.restore();

  ctx.fillStyle = RED_INK;
  ctx.fillRect(boxX, boxY, 10, 290);

  const leftEdge = boxX + 52;
  const rightEdge = boxX + boxW - 52;
  ctx.direction = headRtl ? 'rtl' : 'ltr';
  ctx.textAlign = headRtl ? 'right' : 'left';
  ctx.fillStyle = palette.cardText;
  ctx.font = headRtl
    ? '800 44px "Vazirmatn", sans-serif'
    : '800 42px "Plus Jakarta Sans", sans-serif';
  const headLines = wrapTextLines(ctx, headline, 816).slice(0, 2);
  let yCur = 739;
  headLines.forEach((l) => {
    ctx.fillText(l.text, headRtl ? rightEdge : leftEdge, yCur);
    yCur += 58;
  });

  ctx.direction = subRtl ? 'rtl' : 'ltr';
  ctx.textAlign = subRtl ? 'right' : 'left';
  ctx.font = subRtl
    ? '500 28px "Vazirmatn", sans-serif'
    : '500 27px "Plus Jakarta Sans", sans-serif';
  const subAnchor = subRtl ? rightEdge : leftEdge;
  const subLH = 44;
  const subStart = yCur + 14;
  const subLines = wrapTextLines(ctx, subline, 816).slice(0, 2);
  const targetRect = findPhraseRectInWrappedLines(
    ctx,
    subLines,
    scene.highlightPhrase,
    subAnchor,
    subStart,
    subLH,
    subRtl
  );
  if (targetRect && scene.annotationMode !== 'none') {
    drawRedInkAnnotation(ctx, targetRect, scene.annotationMode, clamp01((progress - 0.1) * 2));
  }
  ctx.fillStyle = palette.cardMuted;
  subLines.forEach((l, i) => {
    ctx.fillText(l.text, subAnchor, subStart + i * subLH);
  });
  ctx.direction = 'ltr';

  if (scene.stampText) {
    ctx.save();
    ctx.translate(boxX + (isEven ? 150 : 770), 721);
    ctx.rotate(-0.18);
    ctx.strokeStyle = RED_INK;
    ctx.fillStyle = RED_INK;
    ctx.lineWidth = 3.5;
    ctx.font = '800 18px "JetBrains Mono", monospace';
    const lbl = scene.stampText.toUpperCase().slice(0, 16);
    const tw = ctx.measureText(lbl).width;
    ctx.strokeRect(-tw * 0.5 - 12, -18, tw + 24, 34);
    ctx.textAlign = 'center';
    ctx.fillText(lbl, 0, 6);
    ctx.restore();
  }
}

function drawVintage2DSequence(
  ctx: CanvasRenderingContext2D,
  scene: DocumentaryScene,
  realImg: HTMLImageElement | undefined,
  uiLang: UiLanguage,
  progress: number
) {
  ctx.fillStyle = '#0e0a07';
  ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);
  const weaveX = Math.sin(progress * 40) * 3.5;
  const weaveY = Math.cos(progress * 33) * 2.2;

  ctx.save();
  ctx.translate(weaveX, weaveY);
  const cardX = 140;
  const cardY = 82;
  const cardW = 1640;
  const cardH = 916;
  if (realImg) {
    drawCoverPhoto(
      ctx,
      realImg,
      cardX,
      cardY,
      cardW,
      cardH,
      'grayscale(0.7) sepia(0.38) contrast(1.16) brightness(0.84)',
      1.03 + progress * 0.06
    );
  } else {
    drawFallbackProceduralMotif(ctx, scene.visualMotif, cardX, cardY, cardW, cardH, scene, progress);
  }

  ctx.strokeStyle = '#e7d6b6';
  ctx.lineWidth = 4;
  ctx.strokeRect(164, 106, 1592, 868);
  ctx.lineWidth = 1.8;
  ctx.strokeRect(178, 120, 1564, 840);

  const corners = [
    [192, 134],
    [1728, 134],
    [192, 946],
    [1728, 946],
  ];
  ctx.fillStyle = RED_INK;
  corners.forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = 'rgba(232, 214, 180, 0.28)';
  for (let sy = 112; sy < 962; sy += 64) {
    ctx.fillRect(36, sy, 46, 30);
    ctx.fillRect(1838, sy, 46, 30);
  }

  const plateW = 1460;
  const plateH = 260;
  const plateX = 230;
  const plateY = 682;
  ctx.fillStyle = 'rgba(22, 16, 11, 0.86)';
  ctx.fillRect(plateX, plateY, plateW, plateH);
  ctx.strokeStyle = 'rgba(235, 217, 184, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(plateX, plateY, plateW, plateH);

  ctx.fillStyle = RED_INK;
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    (scene.yearLabel || scene.monoTag || 'ARCHIVAL NEWSREEL').toUpperCase(),
    HD_WIDTH * 0.5,
    728
  );

  const headline = uiLang === 'fa' ? scene.headlineFa : scene.headlineEn;
  const subline = uiLang === 'fa' ? scene.sublineFa : scene.sublineEn;
  const rtl = isRtlText(headline);
  ctx.fillStyle = '#f3e5cb';
  ctx.font = rtl ? '800 44px "Vazirmatn", sans-serif' : '800 44px "Plus Jakarta Sans", sans-serif';
  ctx.direction = rtl ? 'rtl' : 'ltr';
  ctx.fillText(headline.slice(0, 70), HD_WIDTH * 0.5, 796);

  const subRtl = isRtlText(subline);
  ctx.fillStyle = '#d3c2a4';
  ctx.direction = subRtl ? 'rtl' : 'ltr';
  ctx.font = subRtl
    ? '500 26px "Vazirmatn", sans-serif'
    : '500 26px "Plus Jakarta Sans", sans-serif';
  wrapTextLines(ctx, subline, 1340)
    .slice(0, 2)
    .forEach((l, idx) => {
      ctx.fillText(l.text, HD_WIDTH * 0.5, 854 + idx * 42);
    });
  ctx.direction = 'ltr';

  ctx.strokeStyle = 'rgba(255, 240, 200, 0.22)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) {
    const sx = 240 + ((i * 390 + progress * 1100) % 1440);
    ctx.beginPath();
    ctx.moveTo(sx, 106);
    ctx.lineTo(sx - 5, 974);
    ctx.stroke();
  }
  ctx.restore();

  drawFilmGrainAndVignette(ctx, 0.52);

  let irisProgress = 1;
  if (progress < 0.14) irisProgress = easeOutCubic(progress / 0.14);
  else if (progress > 0.86) irisProgress = easeOutCubic((1 - progress) / 0.14);
  if (irisProgress < 0.99) {
    ctx.save();
    ctx.fillStyle = '#070504';
    ctx.beginPath();
    ctx.rect(0, 0, HD_WIDTH, HD_HEIGHT);
    ctx.arc(
      HD_WIDTH * 0.5,
      HD_HEIGHT * 0.5,
      Math.max(40, irisProgress * 1250),
      0,
      Math.PI * 2,
      true
    );
    ctx.fill();
    ctx.restore();
  }
}

export function findSceneIndexAtTime(scenes: DocumentaryScene[], sec: number): number {
  if (scenes.length === 0) return -1;
  if (sec <= scenes[0].startSec) return 0;
  for (let i = 0; i < scenes.length; i++) {
    if (sec >= scenes[i].startSec && sec < scenes[i].endSec) return i;
  }
  const lastIdx = scenes.length - 1;
  if (sec >= scenes[lastIdx].endSec) return lastIdx;
  // Fallback in case of tiny rounding gaps between scenes: pick nearest preceding scene
  let bestIdx = 0;
  for (let i = 0; i < scenes.length; i++) {
    if (scenes[i].startSec <= sec) bestIdx = i;
  }
  return bestIdx;
}

let cachedTransitionCanvas: HTMLCanvasElement | null = null;
function getTransitionCanvas(width: number, height: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (!cachedTransitionCanvas) {
    cachedTransitionCanvas = document.createElement('canvas');
  }
  if (cachedTransitionCanvas.width !== width || cachedTransitionCanvas.height !== height) {
    cachedTransitionCanvas.width = width;
    cachedTransitionCanvas.height = height;
  }
  return cachedTransitionCanvas;
}

function renderSingleDocumentaryLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: {
    scene: DocumentaryScene & { mapNormalizedX?: number; mapNormalizedY?: number };
    surface: DocumentarySurfaceId;
    uiLang: UiLanguage;
    progress: number;
    customImages?: Map<string, HTMLImageElement>;
    allScenes?: DocumentaryScene[];
  }
) {
  const { scene, surface, uiLang, progress, customImages, allScenes } = options;
  const clampedP = clamp01(progress);
  const realImg = getSceneRealImage(scene, customImages);
  ctx.save();
  ctx.scale(width / HD_WIDTH, height / HD_HEIGHT);

  if (scene.beatType === 'VINTAGE_2D') {
    drawVintage2DSequence(ctx, scene, realImg, uiLang, clampedP);
    ctx.restore();
    return;
  }

  const usesFullBleedCinema =
    Boolean(realImg) &&
    (scene.beatType === 'REVEAL_PHOTO' ||
      scene.beatType === 'MAP_PIN' ||
      scene.beatType === 'TITLE_GLITCH' ||
      scene.beatType === 'DOC_FOCUS' ||
      scene.beatType === 'HIGHLIGHT_LINE' ||
      scene.beatType === 'YEAR_CARD' ||
      scene.beatType === 'THESIS' ||
      scene.beatType === 'NETWORK_REVEAL' ||
      scene.beatType === 'STAMP') &&
    scene.order % 3 !== 0;

  const palette = SURFACE_PALETTES[surface] ?? SURFACE_PALETTES['map-board'];
  const isModernMagazine = surface === 'editorial-magazine';
  const isNoir = surface === 'noir-cinema';
  const isMuseum = surface === 'museum-exhibit';

  if (isModernMagazine) {
    drawSurfaceBackdrop(ctx, surface, palette, clampedP);
    const slide = easeOutCubic(Math.min(1, clampedP * 2.8));
    const isEven = scene.order % 2 === 0;
    const imgX = isEven ? 96 : 920;
    const imgY = 124 + (1 - slide) * 28;
    const imgW = 900;
    const imgH = 780;
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(22,32,24,0.14)';
    ctx.shadowBlur = 28;
    ctx.fillRect(imgX - 18, imgY - 18, imgW + 36, imgH + 36);
    ctx.restore();
    if (realImg) {
      drawCoverPhoto(ctx, realImg, imgX, imgY, imgW, imgH, 'contrast(1.04) saturate(1.06)', 1 + clampedP * 0.05);
    } else {
      drawFallbackProceduralMotif(ctx, scene.visualMotif, imgX, imgY, imgW, imgH, scene, clampedP);
    }
    const textX = isEven ? 1050 : 100;
    const textW = 760;
    ctx.fillStyle = '#1e3823';
    ctx.font = '900 112px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(String(scene.order).padStart(2, '0'), textX, 210);
    ctx.fillStyle = '#dca959';
    ctx.fillRect(textX, 234, 140, 6);
    const headline = uiLang === 'fa' ? scene.headlineFa : scene.headlineEn;
    const subline = uiLang === 'fa' ? scene.sublineFa : scene.sublineEn;
    const headRtl = isRtlText(headline);
    ctx.direction = headRtl ? 'rtl' : 'ltr';
    ctx.textAlign = headRtl ? 'right' : 'left';
    const anchor = headRtl ? textX + textW : textX;
    ctx.fillStyle = palette.cardText;
    ctx.font = headRtl ? '800 50px "Vazirmatn", sans-serif' : '800 48px "Plus Jakarta Sans", sans-serif';
    let curY = 315;
    wrapTextLines(ctx, headline, textW).slice(0, 3).forEach((l) => {
      ctx.fillText(l.text, anchor, curY);
      curY += 68;
    });
    const subRtl = isRtlText(subline);
    ctx.direction = subRtl ? 'rtl' : 'ltr';
    ctx.textAlign = subRtl ? 'right' : 'left';
    ctx.fillStyle = palette.cardMuted;
    ctx.font = subRtl ? '500 30px "Vazirmatn", sans-serif' : '500 28px "Plus Jakarta Sans", sans-serif';
    const subAnchor = subRtl ? textX + textW : textX;
    const subLines = wrapTextLines(ctx, subline, textW).slice(0, 5);
    subLines.forEach((l, idx) => ctx.fillText(l.text, subAnchor, curY + 24 + idx * 48));
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
  } else if (isNoir) {
    drawSurfaceBackdrop(ctx, surface, palette, clampedP);
    const frameX = 110;
    const frameY = 104;
    const frameW = 1700;
    const frameH = 620;
    if (realImg) {
      drawCoverPhoto(ctx, realImg, frameX, frameY, frameW, frameH, 'grayscale(1) contrast(1.28) brightness(0.84)', 1.02 + clampedP * 0.06);
    } else {
      drawFallbackProceduralMotif(ctx, scene.visualMotif, frameX, frameY, frameW, frameH, scene, clampedP);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(frameX, frameY, frameW, frameH);
    const headline = uiLang === 'fa' ? scene.headlineFa : scene.headlineEn;
    const subline = uiLang === 'fa' ? scene.sublineFa : scene.sublineEn;
    const rtl = isRtlText(headline);
    ctx.direction = rtl ? 'rtl' : 'ltr';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = rtl ? '800 44px "Vazirmatn", sans-serif' : '800 42px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(headline.slice(0, 74), HD_WIDTH * 0.5, 796);
    ctx.fillStyle = '#c4c6cf';
    ctx.font = rtl ? '500 28px "Vazirmatn", sans-serif' : '500 27px "Plus Jakarta Sans", sans-serif';
    wrapTextLines(ctx, subline, 1460).slice(0, 2).forEach((l, i) => {
      ctx.fillText(l.text, HD_WIDTH * 0.5, 858 + i * 44);
    });
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
  } else if (isMuseum) {
    drawSurfaceBackdrop(ctx, surface, palette, clampedP);
    const frameX = 120;
    const frameY = 115;
    const frameW = 940;
    const frameH = 740;
    ctx.fillStyle = '#d4af68';
    ctx.fillRect(frameX - 14, frameY - 14, frameW + 28, frameH + 28);
    ctx.fillStyle = '#141e16';
    ctx.fillRect(frameX - 6, frameY - 6, frameW + 12, frameH + 12);
    if (realImg) {
      drawCoverPhoto(ctx, realImg, frameX, frameY, frameW, frameH, 'contrast(1.06) saturate(1.02)', 1 + clampedP * 0.05);
    } else {
      drawFallbackProceduralMotif(ctx, scene.visualMotif, frameX, frameY, frameW, frameH, scene, clampedP);
    }
    drawDossierTypographyCard(ctx, scene, uiLang, palette, 1105, 165, 690, 640, 0, clampedP, false);
  } else if (usesFullBleedCinema && realImg) {
    drawCinematicFullBleedBeat(ctx, scene, realImg, surface, uiLang, clampedP);
  } else {
    drawSurfaceBackdrop(ctx, surface, palette, clampedP);
    ctx.save();
    const zoom = 1 + clampedP * 0.04;
    const panX = (scene.order % 2 === 0 ? -18 : 18) * (clampedP - 0.5);
    ctx.translate(HD_WIDTH * 0.5 + panX, HD_HEIGHT * 0.5);
    ctx.scale(zoom, zoom);
    ctx.translate(-960, -540);

    const isEven = scene.order % 2 === 0;
    const cardSlide = easeOutCubic(Math.min(1, clampedP * 3.2));
    const photoW = 700;
    const photoH = 560;
    const docW = 840;
    const docH = 600;
    const photoX = isEven ? 1020 : 120;
    const photoY = 215 + (1 - cardSlide) * 40;
    const docX = isEven ? 120 : 880;
    const docY = 195;

    const mapTargetX = (scene.mapNormalizedX ?? 0.5) * HD_WIDTH;
    const mapTargetY = Math.max(92, Math.min(190, (scene.mapNormalizedY ?? 0.25) * 420));

    const { pinX, pinY } = drawPinnedPhotoCard(
      ctx,
      scene,
      photoX,
      photoY,
      photoW,
      photoH,
      isEven ? 2.4 : -2.6,
      realImg,
      surface,
      clampedP,
      scene.beatType === 'DOC_FOCUS' || scene.beatType === 'STAMP'
    );

    const { pinX: docPinX, pinY: docPinY } = drawDossierTypographyCard(
      ctx,
      scene,
      uiLang,
      palette,
      docX,
      docY,
      docW,
      docH,
      isEven ? -0.9 : 0.85,
      clampedP,
      true
    );

    drawPushPin(ctx, mapTargetX, mapTargetY, 0.92);
    drawRedYarnString(ctx, pinX, pinY, mapTargetX, mapTargetY, clampedP * 2.4 + 0.35);
    drawRedYarnString(ctx, mapTargetX, mapTargetY, docPinX, docPinY, clampedP * 2 + 0.3);
    ctx.restore();
  }

  if (allScenes && allScenes.length > 1) {
    const barW = 920;
    const barX = 500;
    const barY = 1026;
    const lightHud = usesFullBleedCinema || palette.isDark;
    ctx.fillStyle = lightHud ? 'rgba(255,255,255,0.22)' : 'rgba(28,25,23,0.16)';
    ctx.fillRect(barX, barY, barW, 4);
    ctx.fillStyle = RED_INK;
    ctx.fillRect(barX, barY, barW * (scene.order / allScenes.length), 4);
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.fillStyle = lightHud ? 'rgba(255,255,255,0.85)' : 'rgba(28,25,23,0.72)';
    ctx.textAlign = 'center';
    ctx.fillText(
      `BEAT ${String(scene.order).padStart(2, '0')} / ${String(allScenes.length).padStart(2, '0')}  ·  ${Math.round(scene.startSec)}s – ${Math.round(scene.endSec)}s`,
      HD_WIDTH * 0.5,
      1014
    );
  }

  drawFilmGrainAndVignette(ctx, usesFullBleedCinema ? 0.34 : 0.38);
  ctx.restore();
}

export function renderDocumentaryFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: {
    scene: DocumentaryScene & { mapNormalizedX?: number; mapNormalizedY?: number };
    surface: DocumentarySurfaceId;
    uiLang: UiLanguage;
    progress: number;
    customImages?: Map<string, HTMLImageElement>;
    allScenes?: DocumentaryScene[];
    previousScene?: DocumentaryScene & { mapNormalizedX?: number; mapNormalizedY?: number };
    transitionBlend?: number;
  }
) {
  const { previousScene, transitionBlend } = options;
  const blend = transitionBlend === undefined ? 1 : clamp01(transitionBlend);

  if (previousScene && blend < 0.995) {
    renderSingleDocumentaryLayer(ctx, width, height, {
      ...options,
      scene: previousScene,
      progress: 0.96,
    });
    const offscreen = getTransitionCanvas(width, height);
    const offCtx = offscreen?.getContext('2d');
    if (offscreen && offCtx) {
      offCtx.clearRect(0, 0, width, height);
      renderSingleDocumentaryLayer(offCtx, width, height, options);
      ctx.save();
      ctx.globalAlpha = easeOutCubic(blend);
      ctx.drawImage(offscreen, 0, 0, width, height);
      ctx.restore();
      return;
    }
  }

  renderSingleDocumentaryLayer(ctx, width, height, options);
}

export function normalizeScenesTiming(
  list: DocumentaryScene[],
  targetTotalSec: number
): DocumentaryScene[] {
  if (list.length === 0) return list;
  const safeTotal = Math.max(1.5, targetTotalSec);
  const rawSpans = list.map((sc) => {
    const existingSpan = Number(sc.endSec) - Number(sc.startSec);
    if (Number.isFinite(existingSpan) && existingSpan > 0.25) {
      return existingSpan;
    }
    const textLen = Math.max(
      18,
      ((sc.sublineFa || sc.sublineEn || '') + ' ' + (sc.headlineFa || sc.headlineEn || '')).trim().length
    );
    return Math.max(1.5, textLen / 14);
  });

  const minFloor = Math.min(0.8, safeTotal / (list.length * 1.35));
  const rawSum = rawSpans.reduce((a, b) => a + b, 0) || list.length;
  const provisional = rawSpans.map((sp) => Math.max(minFloor, (sp / rawSum) * safeTotal));
  const provSum = provisional.reduce((a, b) => a + b, 0) || safeTotal;

  let cursor = 0;
  return list.map((sc, i) => {
    const startSec = Number(cursor.toFixed(2));
    const slice = (provisional[i] / provSum) * safeTotal;
    const endSec =
      i === list.length - 1
        ? Number(safeTotal.toFixed(2))
        : Number(Math.min(safeTotal, startSec + slice).toFixed(2));
    cursor = endSec;
    return { ...sc, order: i + 1, startSec, endSec };
  });
}

export async function preloadCustomImages(
  scenes: DocumentaryScene[],
  existingImages?: Map<string, HTMLImageElement>
): Promise<Map<string, HTMLImageElement>> {
  const map = new Map<string, HTMLImageElement>();
  if (existingImages) {
    existingImages.forEach((img, key) => {
      if (img && img.complete && img.naturalWidth > 0) {
        map.set(key, img);
      }
    });
  }

  const urls = Array.from(
    new Set(
      scenes
        .flatMap((s) => [
          s.customImageUrl,
          s.resolvedImageUrl,
          ...(s.availablePhotoUrls?.slice(0, 3).map((p) => p.proxyUrl) ?? []),
        ])
        .filter((u): u is string => Boolean(u && u.trim()))
    )
  ).filter((url) => !map.has(url));

  await Promise.all(
    urls.map(
      (url) =>
        new Promise<void>((resolve) => {
          let settled = false;
          const finish = () => {
            if (!settled) {
              settled = true;
              clearTimeout(timer);
              resolve();
            }
          };
          const timer = window.setTimeout(finish, 16000);
          const img = new Image();
          if (!url.startsWith('blob:') && !url.startsWith('data:')) {
            img.crossOrigin = 'anonymous';
          }
          img.onload = () => {
            if (img.naturalWidth > 0) map.set(url, img);
            finish();
          };
          img.onerror = finish;
          img.src = url;
        })
    )
  );

  return map;
}

export function renderScenePreviewDataUrl(
  scene: DocumentaryScene,
  surface: DocumentarySurfaceId,
  uiLang: UiLanguage,
  customImages?: Map<string, HTMLImageElement>,
  allScenes?: DocumentaryScene[],
  width = 960,
  height = 540
): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  renderDocumentaryFrame(ctx, width, height, {
    scene,
    surface,
    uiLang,
    progress: 0.72,
    customImages,
    allScenes,
  });
  return canvas.toDataURL('image/png');
}

export async function renderSceneToPngBlob(
  scene: DocumentaryScene,
  surface: DocumentarySurfaceId,
  uiLang: UiLanguage,
  customImages?: Map<string, HTMLImageElement>,
  allScenes?: DocumentaryScene[]
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = HD_WIDTH;
  canvas.height = HD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  renderDocumentaryFrame(ctx, HD_WIDTH, HD_HEIGHT, {
    scene,
    surface,
    uiLang,
    progress: 0.78,
    customImages,
    allScenes,
  });
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('PNG encode failed'));
    }, 'image/png');
  });
}

function concatAudioBuffers(ctx: AudioContext, buffers: AudioBuffer[]): AudioBuffer {
  if (buffers.length === 1) return buffers[0];
  const channels = Math.max(...buffers.map((b) => b.numberOfChannels));
  const sampleRate = buffers[0].sampleRate;
  const totalLen = buffers.reduce((sum, b) => sum + b.length, 0);
  const out = ctx.createBuffer(channels, totalLen, sampleRate);
  for (let ch = 0; ch < channels; ch++) {
    const outData = out.getChannelData(ch);
    let offset = 0;
    for (const buf of buffers) {
      const src = buf.getChannelData(Math.min(ch, buf.numberOfChannels - 1));
      outData.set(src, offset);
      offset += buf.length;
    }
  }
  return out;
}

export async function exportDocumentaryVideoWithAudio(options: {
  scenes: DocumentaryScene[];
  surface: DocumentarySurfaceId;
  audioUrls: string[];
  uiLang: UiLanguage;
  playbackRate?: number;
  existingImages?: Map<string, HTMLImageElement>;
  onProgress?: (pct: number) => void;
}): Promise<{ blob: Blob; mimeType: string; fileExtension: string }> {
  const { scenes, surface, audioUrls, uiLang, playbackRate = 1, existingImages, onProgress } = options;
  if (scenes.length === 0) throw new Error('No documentary scenes available to export.');

  const safeRate = Math.max(0.5, Math.min(2, Number(playbackRate) || 1));

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((r) => window.setTimeout(r, 900)),
    ]);
  }

  const customImages = await preloadCustomImages(scenes, existingImages);
  let audioCtx: AudioContext | null = null;
  let mergedAudioBuffer: AudioBuffer | null = null;

  if (audioUrls.length > 0) {
    audioCtx = new AudioContext();
    const decoded: AudioBuffer[] = [];
    for (const url of audioUrls) {
      const arr = await (await fetch(url)).arrayBuffer();
      const buf = await audioCtx.decodeAudioData(arr);
      decoded.push(buf);
    }
    if (decoded.length > 0) {
      mergedAudioBuffer = concatAudioBuffers(audioCtx, decoded);
    }
  }

  const orderedScenes = [...scenes].sort((a, b) => a.order - b.order);
  const lastSceneEnd = orderedScenes[orderedScenes.length - 1]?.endSec ?? 20;
  const rawTotalDurationSec = mergedAudioBuffer
    ? Math.max(2, mergedAudioBuffer.duration)
    : Math.max(4, lastSceneEnd);

  // Sync video & scene durations accurately with selected playback speed
  const totalDurationSec = Math.max(1.5, rawTotalDurationSec / safeRate);

  const allPositiveMonotonic = orderedScenes.every((sc, i) => {
    const span = sc.endSec - sc.startSec;
    const prevEnd = i === 0 ? 0 : orderedScenes[i - 1].endSec;
    return span > 0.2 && sc.startSec >= prevEnd - 0.15;
  });
  const scaledScenes =
    allPositiveMonotonic && Math.abs(lastSceneEnd - rawTotalDurationSec) <= 0.35
      ? orderedScenes.map((s, i) => ({
          ...s,
          order: i + 1,
          startSec: Number((s.startSec / safeRate).toFixed(2)),
          endSec:
            i === orderedScenes.length - 1
              ? Number(totalDurationSec.toFixed(2))
              : Number((s.endSec / safeRate).toFixed(2)),
        }))
      : normalizeScenesTiming(orderedScenes, totalDurationSec);

  const videoW = 1280;
  const videoH = 720;
  const canvas = document.createElement('canvas');
  canvas.width = videoW;
  canvas.height = videoH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    if (audioCtx) await audioCtx.close();
    throw new Error('Could not initialize video export canvas.');
  }

  // Ensure audio context is running BEFORE MediaRecorder starts so A/V start synchronously on frame 0
  if (audioCtx && audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }

  const stream = canvas.captureStream(24);
  let audioSource: AudioBufferSourceNode | null = null;
  if (audioCtx && mergedAudioBuffer) {
    const dest = audioCtx.createMediaStreamDestination();
    audioSource = audioCtx.createBufferSource();
    audioSource.buffer = mergedAudioBuffer;
    audioSource.playbackRate.value = safeRate;
    audioSource.connect(dest);
    const track = dest.stream.getAudioTracks()[0];
    if (track) stream.addTrack(track);
  }

  const chosenMime =
    [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4',
    ].find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

  const recorder = chosenMime
    ? new MediaRecorder(stream, { mimeType: chosenMime, videoBitsPerSecond: 4500000 })
    : new MediaRecorder(stream);

  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  return new Promise((resolve, reject) => {
    let rafId = 0;
    let pumpId = 0;
    let finished = false;
    let lastDrawnMs = -1;

    // Render frame 0 prior to starting recording
    renderDocumentaryFrame(ctx, videoW, videoH, {
      scene: scaledScenes[0],
      surface,
      uiLang,
      progress: 0.04,
      customImages,
      allScenes: scaledScenes,
    });

    recorder.start(250);
    const startWall = performance.now();
    const audioStartCtxTime = audioCtx ? audioCtx.currentTime : null;
    if (audioSource && audioCtx) {
      audioSource.start(0);
    }

    const getElapsedSec = () => {
      if (audioCtx && audioStartCtxTime !== null && audioCtx.state === 'running') {
        return Math.max(0, audioCtx.currentTime - audioStartCtxTime);
      }
      return (performance.now() - startWall) / 1000;
    };

    const finish = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(rafId);
      clearInterval(pumpId);
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // ignore
        }
      }
    };

    recorder.onstop = () => {
      if (audioSource) {
        try {
          audioSource.stop();
        } catch {
          // ignore
        }
      }
      if (audioCtx) void audioCtx.close();
      const finalMime = recorder.mimeType || chosenMime || 'video/webm';
      const ext = finalMime.includes('mp4') ? 'mp4' : 'webm';
      onProgress?.(100);
      resolve({
        blob: new Blob(chunks, { type: finalMime }),
        mimeType: finalMime,
        fileExtension: ext,
      });
    };

    recorder.onerror = (ev) => {
      finished = true;
      cancelAnimationFrame(rafId);
      clearInterval(pumpId);
      if (audioCtx) void audioCtx.close();
      reject(ev);
    };

    const paintAtElapsed = (elapsedSec: number) => {
      const nowMs = performance.now();
      if (nowMs - lastDrawnMs < 32 && elapsedSec < totalDurationSec) return;
      lastDrawnMs = nowMs;

      const pct = Math.min(99, Math.round((elapsedSec / totalDurationSec) * 100));
      onProgress?.(pct);
      const activeIdx = Math.max(0, findSceneIndexAtTime(scaledScenes, elapsedSec));
      const activeScene = scaledScenes[activeIdx] ?? scaledScenes[scaledScenes.length - 1];
      const previousScene = activeIdx > 0 ? scaledScenes[activeIdx - 1] : undefined;
      const transitionBlend =
        previousScene !== undefined
          ? clamp01((elapsedSec - activeScene.startSec) / 0.4)
          : 1;
      const segLen = Math.max(0.35, activeScene.endSec - activeScene.startSec);
      const localProgress = clamp01((elapsedSec - activeScene.startSec) / segLen);

      renderDocumentaryFrame(ctx, videoW, videoH, {
        scene: activeScene,
        surface,
        uiLang,
        progress: localProgress,
        customImages,
        allScenes: scaledScenes,
        previousScene,
        transitionBlend,
      });
    };

    const drawLoop = () => {
      if (finished) return;
      const elapsedSec = getElapsedSec();
      paintAtElapsed(elapsedSec);
      if (elapsedSec >= totalDurationSec + 0.06) {
        finish();
        return;
      }
      rafId = requestAnimationFrame(drawLoop);
    };

    rafId = requestAnimationFrame(drawLoop);
    pumpId = window.setInterval(() => {
      if (finished) return;
      const elapsedSec = getElapsedSec();
      paintAtElapsed(elapsedSec);
      if (elapsedSec >= totalDurationSec + 0.08) {
        finish();
      }
    }, 42);
  });
}
