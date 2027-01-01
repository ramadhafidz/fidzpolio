import { mascot, pixelStem } from './Mascot';

type RGB = [number, number, number];

type IntroCell = {
  x: number;
  y: number;
  size: number;
};

type LedgerIntroOptions = {
  ctx: CanvasRenderingContext2D;
  host: HTMLElement;
  width: number;
  height: number;
  step: number;
  cells: IntroCell[];
  inkRgb: RGB;
  accentRgb: RGB;
  limeRgb: RGB;
  drawCell: (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, blend: number) => void;
};

type Pixel = {
  x: number;
  y: number;
  size: number;
  color: RGB;
};

const clamp01 = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t);
const smoothStep = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mixRgb = (from: RGB, to: RGB, amount: number): RGB => [
  from[0] + (to[0] - from[0]) * amount,
  from[1] + (to[1] - from[1]) * amount,
  from[2] + (to[2] - from[2]) * amount,
];
const rgbCss = (rgb: RGB) => `rgb(${Math.round(rgb[0])} ${Math.round(rgb[1])} ${Math.round(rgb[2])})`;

// The header and copy in portfolio.css share the release frame as time zero.
export const introWakeMs = 1200;
export const introDurationMs = 3200;
export const fieldReadyMs = 2000;

// Recursively partition the real grid. Each shard owns a compact neighborhood,
// including partial rows and columns at the viewport edges.
function neighborhoods(cells: IntroCell[], count: number): IntroCell[][] {
  if (!cells.length) return [];
  if (count <= 1) return [cells];
  let minX = Infinity, minY = Infinity, maxX = 0, maxY = 0;
  for (const { x, y } of cells) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  const wide = maxX - minX >= maxY - minY;
  cells.sort(wide ? (a, b) => a.x - b.x || a.y - b.y : (a, b) => a.y - b.y || a.x - b.x);
  const first = Math.floor(count / 2);
  const mid = Math.round(cells.length * first / count);
  return [
    ...neighborhoods(cells.slice(0, mid), first),
    ...neighborhoods(cells.slice(mid), count - first),
  ];
}

export function createLedgerIntro({
  ctx,
  host,
  width,
  height,
  step,
  cells,
  inkRgb,
  accentRgb,
  limeRgb,
  drawCell,
}: LedgerIntroOptions) {
  // Sample the SVG at release, after its anticipation movement has finished.
  const box = host.querySelector('.hero-piko')!.getBoundingClientRect();
  const bounds = host.getBoundingClientRect();
  const cx = box.left - bounds.left + box.width / 2;
  const cy = box.top - bounds.top + box.height / 2;
  const scale = box.width / 88;
  const head = new Path2D(mascot.byte);
  const stem = new Path2D(pixelStem);
  const pixels: Pixel[] = [];

  // Larger tiles on narrow screens keep the burst clear of the headline.
  // Sample the antenna separately so it keeps its silhouette on both grids.
  const tile = width < 700 ? 8 : 6;
  const firstRow = 50 - (Math.floor(56 / tile) - 1) * tile / 2;
  ctx.save();
  ctx.resetTransform();
  for (let y = firstRow; y < 78; y += tile) {
    for (let x = 340 + tile / 2; x < 400; x += tile) {
      if (!ctx.isPointInPath(head, x, y)) continue;
      const eye = y >= 43 && y < 59 && ((x >= 355 && x < 367) || (x >= 375 && x < 387));
      pixels.push({ x, y, size: tile, color: eye ? limeRgb : inkRgb });
    }
  }
  for (const x of [382, 386]) {
    if (ctx.isPointInPath(stem, x, 19)) pixels.push({ x, y: 19, size: 6, color: inkRgb });
  }
  ctx.restore();
  for (let y = 6; y < 21; y += 6) {
    for (let x = 390; x < 405; x += 6) pixels.push({ x, y, size: 6, color: accentRgb });
  }

  const faceY = cy + 9 * scale;
  const diagonal = Math.hypot(Math.max(cx, width - cx), Math.max(faceY, height - faceY));
  const groups = neighborhoods(cells, Math.min(cells.length, pixels.length)).map(targets => {
    const x = targets.reduce((sum, point) => sum + point.x, 0) / targets.length;
    const y = targets.reduce((sum, point) => sum + point.y, 0) / targets.length;
    return { x, y, targets, angle: Math.atan2(y - faceY, x - cx) };
  });
  const bearing = (pixel: Pixel) => Math.atan2(pixel.y - 50, pixel.x - 370);
  pixels.sort((a, b) => bearing(a) - bearing(b));
  groups.sort((a, b) => a.angle - b.angle);

  const pieces = groups.map((group, index) => {
    const pixel = pixels[index];
    const spread = (index * 73 % 101) / 101;
    const spin = Math.sin(index * 17);
    const depth = (index * 37 % 67) / 67;
    const angle = group.angle + 0.42 * spin;
    const reach = (14 + spread * 120) * scale;
    const delay = 40 + Math.hypot(pixel.x - 370, pixel.y - 50) * 0.8;
    const distance = Math.hypot(group.x - cx, group.y - faceY) / diagonal;
    const split = 380 + 260 * depth + (pixel.color === limeRgb ? 100 : 0);
    const landing = 1260 + 660 * distance + 80 * spread;
    // Tile the parent square exactly, even for a non-square number of cells.
    const count = group.targets.length;
    const bands = Math.round(Math.sqrt(count));
    const children = group.targets.map((cell, i) => {
      const row = Math.floor(i * bands / count);
      const first = Math.ceil(row * count / bands);
      const columns = Math.ceil((row + 1) * count / bands) - first;
      const radius = Math.hypot(cell.x - cx, cell.y - faceY) / diagonal;
      const dx = cell.x - group.x;
      const dy = cell.y - group.y;
      const seed = Math.sin(i * 31 + index * 13);
      return {
        cell, dx, dy,
        startX: (i - first + 0.5) / columns - 0.5,
        startY: (row + 0.5) / bands - 0.5,
        width: 1 / columns, height: 1 / bands,
        arcX: -dy * 0.22 + step * seed * 0.75,
        arcY: dx * 0.22 + step * Math.cos(i * 11 + index) * 0.75,
        // Dim from the center out, with a softer landing behind the copy.
        fadeAt: 1390 + radius * 660,
        alpha: (0.56 - 0.17 * radius) * (1 - 0.65 * smoothStep((cell.y / height - 0.4) / 0.34)),
      };
    });
    return {
      x: cx + (pixel.x - 370) * scale * 0.72, y: faceY + (pixel.y - 50) * scale * 0.72,
      kickX: Math.cos(angle) * Math.min(reach, width * 0.36),
      kickY: Math.sin(angle) * reach * 0.85,
      spin, depth, size: pixel.size * scale, color: pixel.color, delay, split, landing,
      targetX: group.x, targetY: group.y, children,
    };
  });

  const violet = rgbCss(accentRgb);
  return (ms: number) => {
    ctx.save();
    for (const piece of pieces) {
      if (ms < piece.delay) continue;
      const age = ms - piece.delay;
      const impulse = 1 - Math.exp(-age / 195);
      const settle = smoothStep(age / (piece.landing - piece.delay));
      const turn = Math.sin(Math.PI * settle);
      const x = lerp(piece.x + piece.kickX * impulse, piece.targetX, settle) - piece.kickY * turn * 0.22;
      const y = lerp(piece.y + piece.kickY * impulse, piece.targetY, settle) + (piece.kickX * 0.22 - step) * turn;
      const side = piece.size * lerp(1, 0.55 + piece.depth * 0.48, impulse);
      const sparkAge = age - piece.depth * 260;
      const spark = piece.color === limeRgb;
      const tint = spark ? smoothStep((sparkAge - 300) / 120) : smoothStep(age / 360);
      ctx.fillStyle = tint === 1 ? violet : rgbCss(mixRgb(piece.color, accentRgb, tint));

      if (ms < piece.split) {
        const glint = spark && sparkAge > 0 && sparkAge < 380
          ? Math.sin(Math.PI * sparkAge / 380) ** 2 : 0;
        ctx.save();
        ctx.globalAlpha = 1;
        ctx.translate(x, y);
        ctx.rotate(impulse * piece.spin * (1 - glint) * (1 - smoothStep(ms / piece.split)));
        const ray = side * glint;
        ctx.fillRect(-side / 2 - ray, -side / 2, side + 2 * ray, side);
        if (glint > 0) ctx.fillRect(-side / 2, -side / 2 - ray, side, side + 2 * ray);
        ctx.restore();
        continue;
      }

      // Children inherit the parent's moving center. Fan out quickly, then
      // close the last gap with zero velocity at the exact Ledger coordinates.
      const t = clamp01((ms - piece.split) / (piece.landing - piece.split));
      const fan = 1 - (1 - t) ** 3;
      const arc = 6.75 * t * (1 - t) ** 2;
      const morph = smoothStep((t - 0.35) / 0.65);
      const chip = step * 0.135;
      const open = smoothStep(t / 0.25);
      for (const child of piece.children) {
        const fade = 1 - smoothStep((ms - child.fadeAt) / 1050);
        if (!fade) continue;
        const px = x + lerp(side * child.startX, child.dx, fan) + child.arcX * arc;
        const py = y + lerp(side * child.startY, child.dy, fan) + child.arcY * arc;
        const header = 0.28 + 0.72 * smoothStep((py - 45) / 95);
        ctx.globalAlpha = lerp(0.92, child.alpha, smoothStep(t)) * header * fade;
        if (!morph) {
          const w = lerp(side * child.width, chip, open);
          const h = lerp(side * child.height, chip, open);
          ctx.fillRect(px - w / 2, py - h / 2, w, h);
        } else {
          drawCell(ctx, px, py, lerp(chip, child.cell.size, morph), 0.28 * (1 - morph));
        }
      }
    }
    ctx.restore();
  };
}
