'use client';

import { useEffect, useRef } from 'react';
import { WALLPAPERS, type WallpaperId } from './data';

const stars = Array.from({ length: 42 }, (_, i) => ({
  x: ((i * 73 + 19) % 100) / 100,
  y: ((i * 41 + 7) % 62) / 100,
  s: i % 5 === 0 ? 4 : 2,
  phase: i * 0.9,
  firefly: i % 9 === 0,
}));

function drawCross(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.fillRect(cx - 1, cy - r, 2, r * 2);
  ctx.fillRect(cx - r, cy - 1, r * 2, 2);
}

export function Wallpaper({ id }: { id: WallpaperId }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const start = performance.now();
    let raf = 0;

    function draw(now: number) {
      if (!ctx) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const t = (now - start) / 1000;
      const p = WALLPAPERS[id];

      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, p.bgTop);
      grad.addColorStop(1, p.bgBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const step = w < 600 ? 42 : 52;
      ctx.fillStyle = p.grid;
      for (let y = 32; y < h; y += step) {
        for (let x = 24; x < w; x += step) {
          if (id === 'cream' && y > h * 0.72) continue;
          drawCross(ctx, x, y, 4);
        }
      }

      const mx = Math.floor(w * 0.57);
      const my = Math.floor(h * 0.21);
      const ms = w < 600 ? 44 : 68;
      ctx.fillStyle = p.moon;
      ctx.fillRect(mx - ms * 0.35, my - ms * 0.5, ms * 0.7, ms);
      ctx.fillRect(mx - ms * 0.5, my - ms * 0.35, ms, ms * 0.7);
      if (id !== 'cream') {
        ctx.fillStyle = grad;
        ctx.fillRect(mx - ms * 0.05, my - ms * 0.42, ms * 0.48, ms * 0.65);
      }

      for (const s of stars) {
        const pulse = motion.matches ? 1 : 0.45 + 0.55 * Math.sin(t * 2.1 + s.phase);
        const sx = Math.floor(s.x * w);
        const sy = Math.floor((s.firefly ? 0.58 + 0.2 * Math.sin(t * 0.5 + s.phase) : s.y) * h);
        ctx.globalAlpha = s.firefly ? 0.35 + pulse * 0.55 : pulse * 0.78;
        ctx.fillStyle = s.firefly ? p.spark : p.star;
        ctx.fillRect(sx, sy, s.s, s.s);
      }
      ctx.globalAlpha = 1;

      const block = 16;
      ctx.fillStyle = p.hill1;
      for (let x = 0; x < w + block; x += block) {
        const ridge = Math.round((Math.sin(x * 0.0065 + 1.2) * 32 + Math.cos(x * 0.015) * 18) / block) * block;
        const top = Math.floor((h * 0.78 - ridge) / block) * block;
        ctx.fillRect(x, top, block, h - top);
      }
      ctx.fillStyle = p.hill2;
      for (let x = 0; x < w + block; x += block) {
        const ridge = Math.round((Math.sin(x * 0.009 + 3.4) * 26 + Math.cos(x * 0.022) * 14) / block) * block;
        const top = Math.floor((h * 0.87 - ridge) / block) * block;
        ctx.fillRect(x, top, block, h - top);
      }
    }

    function resize() {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      draw(performance.now());
    }

    function tick(now: number) {
      draw(now);
      if (!motion.matches && !document.hidden) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    }

    function restart() {
      cancelAnimationFrame(raf);
      raf = 0;
      draw(performance.now());
      if (!motion.matches && !document.hidden) raf = requestAnimationFrame(tick);
    }

    resize();
    if (!motion.matches && !document.hidden) raf = requestAnimationFrame(tick);
    window.addEventListener('resize', resize);
    motion.addEventListener('change', restart);
    document.addEventListener('visibilitychange', restart);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      motion.removeEventListener('change', restart);
      document.removeEventListener('visibilitychange', restart);
    };
  }, [id]);

  return <canvas ref={ref} className="piko-wp-canvas" aria-hidden="true" />;
}
