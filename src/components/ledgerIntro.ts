import { mascot, pixelStem } from './Mascot';

const progress = (t: number) => Math.min(1, Math.max(0, t));
const out = (t: number) => 1 - (1 - progress(t)) ** 3;

export function createLedgerIntro(ctx: CanvasRenderingContext2D, width: number, height: number,
  step: number, ink: string, accent: string, lime: string) {
  const cx = width / 2;
  const cy = Math.min(height, window.innerHeight) / 2;
  const scale = Math.min(2.2, width / 280, window.innerHeight / 320);
  const head = new Path2D(mascot.byte);
  const stem = new Path2D(pixelStem);
  const snap = (position: number) => (Math.floor(position / step) + 0.5) * step;
  const pieces: {
    x: number; y: number; endX: number; endY: number; delay: number;
    arc: number; color: string; lit: boolean;
  }[] = [];
  // Sample the shared silhouette once. Every fragment travels to a Ledger cell.
  ctx.save();
  ctx.resetTransform();
  for (let y = 5; y < 78; y += 4) {
    for (let x = 342; x < 406; x += 4) {
      const tip = x >= 387 && y <= 21;
      const eye = y >= 43 && y < 59 && ((x >= 355 && x < 367) || (x >= 375 && x < 387));
      if (!(tip || ctx.isPointInPath(head, x, y) || ctx.isPointInPath(stem, x, y))) continue;
      const dx = x - 370;
      const dy = y - 41;
      const seed = (x * 13 + y * 37) % 101 / 101;
      const angle = Math.atan2(dy, dx) + (seed - 0.5) * 1.35;
      const spread = Math.min(1, Math.hypot(dx, dy) / 32) * (0.68 + 0.32 * seed);
      pieces.push({
        x: cx + dx * scale, y: cy + dy * scale,
        endX: snap(width * (0.56 + 0.4 * Math.cos(angle) * spread)),
        endY: snap(height * (0.35 + 0.27 * Math.sin(angle) * spread)),
        delay: 120 * seed + Math.max(0, 38 - Math.hypot(dx, dy)) * 3,
        arc: (seed - 0.5) * step * 2,
        color: tip || eye ? lime : seed < 0.65 ? accent : ink, lit: tip || eye,
      });
    }
  }
  ctx.restore();

  return (ms: number) => {
    ctx.save();
    for (const piece of pieces) {
      const t = progress((ms - piece.delay) / 900);
      const travel = out(t);
      const bend = Math.sin(Math.PI * travel) * piece.arc;
      const x = piece.x + (piece.endX - piece.x) * travel + bend;
      const y = piece.y + (piece.endY - piece.y) * travel - Math.abs(bend);
      const size = 4 * scale + (step * 0.36 - 4 * scale) * travel;
      ctx.fillStyle = t === 0 && !piece.lit ? ink : piece.color;
      ctx.globalAlpha = (1 - progress((t - 0.24) / 0.76)) ** 2;
      ctx.beginPath();
      ctx.roundRect(x - size / 2, y - size / 2, size, size, size * 0.5 * progress((t - 0.25) * 2));
      ctx.fill();
    }
    ctx.restore();
  };
}
