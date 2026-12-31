'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { PIXEL_ICONS } from './data';

type Drop = { x: number; y: number; vy: number; type: 'byte' | 'trophy' | 'heart' | 'bug'; size: number };

const BEST_KEY = 'fidzpolio.pikoos.catch.best';

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

export function SignalCatch({ active }: { active: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<'idle' | 'playing' | 'over'>('idle');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(readBest);
  const [lives, setLives] = useState(3);

  const activeRef = useRef(active);
  const runningRef = useRef(false);
  const keysRef = useRef({ left: false, right: false });
  const sizeRef = useRef({ w: 380, h: 260 });
  const playerXRef = useRef(190);
  const dropsRef = useRef<Drop[]>([]);
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const bestRef = useRef(best);
  const rafRef = useRef(0);
  const lastRef = useRef(0);
  const elapsedRef = useRef(0);
  const spawnRef = useRef(0.25);

  useEffect(() => {
    activeRef.current = active;
    if (!active) {
      keysRef.current.left = false;
      keysRef.current.right = false;
    }
  }, [active]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    const { w, h } = sizeRef.current;

    ctx.fillStyle = '#0a1009';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(163, 230, 53, 0.1)';
    for (let y = 20; y < h; y += 36) {
      for (let x = 20; x < w; x += 36) {
        ctx.fillRect(x - 1, y - 3, 2, 6);
        ctx.fillRect(x - 3, y - 1, 6, 2);
      }
    }
    ctx.fillStyle = '#a3e63555';
    ctx.fillRect(0, h - 12, w, 2);

    for (const d of dropsRef.current) {
      const dx = Math.round(d.x - d.size / 2);
      const dy = Math.round(d.y - d.size / 2);
      if (d.type === 'byte') {
        ctx.fillStyle = '#a3e635';
        ctx.fillRect(dx, dy, 12, 12);
        ctx.fillStyle = '#0a1009';
        ctx.fillRect(dx + 4, dy + 4, 4, 4);
      } else if (d.type === 'trophy') {
        ctx.fillStyle = '#fcd34d';
        ctx.fillRect(dx + 2, dy, 12, 10);
        ctx.fillRect(dx, dy + 2, 16, 4);
        ctx.fillRect(dx + 6, dy + 10, 4, 4);
        ctx.fillRect(dx + 4, dy + 14, 8, 2);
      } else if (d.type === 'heart') {
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(dx + 1, dy + 2, 5, 5);
        ctx.fillRect(dx + 8, dy + 2, 5, 5);
        ctx.fillRect(dx, dy + 4, 14, 4);
        ctx.fillRect(dx + 2, dy + 8, 10, 3);
        ctx.fillRect(dx + 5, dy + 11, 4, 3);
      } else {
        ctx.fillStyle = '#7c3aed';
        ctx.fillRect(dx, dy + 2, 14, 10);
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(dx + 2, dy + 5, 3, 3);
        ctx.fillRect(dx + 9, dy + 5, 3, 3);
        ctx.fillStyle = '#c4b5fd';
        ctx.fillRect(dx + 2, dy, 2, 2);
        ctx.fillRect(dx + 10, dy, 2, 2);
      }
    }

    const cx = Math.round(playerXRef.current);
    const cy = h - 34;
    ctx.fillStyle = '#a3e635';
    ctx.fillRect(cx + 8, cy - 10, 4, 8);
    ctx.fillRect(cx + 12, cy - 14, 8, 8);
    ctx.fillStyle = '#f4efe6';
    ctx.fillRect(cx - 12, cy - 2, 24, 24);
    ctx.fillRect(cx - 16, cy + 2, 32, 16);
    ctx.fillStyle = '#101014';
    ctx.fillRect(cx - 9, cy + 5, 6, 8);
    ctx.fillRect(cx + 3, cy + 5, 6, 8);
  }, []);

  const resize = useCallback(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!stage || !canvas || !ctx) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const w = Math.max(200, Math.floor(rect.width));
    const h = Math.max(160, Math.floor(rect.height));
    sizeRef.current = { w, h };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    playerXRef.current = Math.min(Math.max(24, playerXRef.current), w - 24);
    draw();
  }, [draw]);

  const stop = useCallback(() => {
    runningRef.current = false;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
  }, []);

  const stepRef = useRef<(now: number) => void>(() => {});
  useEffect(() => {
    stepRef.current = (now: number) => {
      if (!runningRef.current) return;
      const dt = Math.min(0.05, (now - lastRef.current) / 1000);
      lastRef.current = now;
      if (activeRef.current && !document.hidden) {
        const { w, h } = sizeRef.current;
        elapsedRef.current += dt;
        spawnRef.current -= dt;
        if (spawnRef.current <= 0) {
          const roll = Math.random();
          let type: Drop['type'] = 'byte';
          if (roll < 0.28 + Math.min(0.18, elapsedRef.current * 0.004)) type = 'bug';
          else if (roll > 0.92 && livesRef.current < 3) type = 'heart';
          else if (roll > 0.84) type = 'trophy';
          dropsRef.current.push({
            x: 20 + Math.random() * Math.max(40, w - 40),
            y: -16,
            vy: 95 + Math.min(130, elapsedRef.current * 3.5) + Math.random() * 45,
            type,
            size: type === 'trophy' ? 16 : 14,
          });
          spawnRef.current = Math.max(0.32, 0.78 - elapsedRef.current * 0.014);
        }

        const dir = (keysRef.current.right ? 1 : 0) - (keysRef.current.left ? 1 : 0);
        playerXRef.current = Math.min(w - 22, Math.max(22, playerXRef.current + dir * 280 * dt));

        const px = playerXRef.current;
        const py = h - 24;
        let ended = false;
        dropsRef.current = dropsRef.current.filter(d => {
          d.y += d.vy * dt;
          if (Math.abs(d.x - px) < 24 && Math.abs(d.y - py) < 20) {
            if (d.type === 'bug') {
              livesRef.current -= 1;
              setLives(livesRef.current);
              if (livesRef.current <= 0) ended = true;
            } else if (d.type === 'heart') {
              livesRef.current = Math.min(3, livesRef.current + 1);
              setLives(livesRef.current);
            } else {
              scoreRef.current += d.type === 'trophy' ? 50 : 10;
              setScore(scoreRef.current);
              if (scoreRef.current > bestRef.current) {
                bestRef.current = scoreRef.current;
                setBest(bestRef.current);
                try {
                  localStorage.setItem(BEST_KEY, String(bestRef.current));
                } catch {
                  // Ignore storage restrictions.
                }
              }
            }
            return false;
          }
          return d.y < h + 16;
        });

        draw();
        if (ended) {
          stop();
          setPhase('over');
          return;
        }
      }
      rafRef.current = requestAnimationFrame(next => stepRef.current(next));
    };
  }, [draw, stop]);

  function start() {
    stop();
    dropsRef.current = [];
    scoreRef.current = 0;
    livesRef.current = 3;
    elapsedRef.current = 0;
    spawnRef.current = 0.25;
    playerXRef.current = sizeRef.current.w / 2;
    setScore(0);
    setLives(3);
    setPhase('playing');
    runningRef.current = true;
    lastRef.current = performance.now();
    rafRef.current = requestAnimationFrame(next => stepRef.current(next));
  }

  useEffect(() => {
    resize();
    const observer = new ResizeObserver(resize);
    if (stageRef.current) observer.observe(stageRef.current);
    const down = (event: KeyboardEvent) => {
      if (!activeRef.current) return;
      if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') keysRef.current.left = true;
      if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') keysRef.current.right = true;
    };
    const up = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') keysRef.current.left = false;
      if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') keysRef.current.right = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      stop();
      observer.disconnect();
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [resize, stop]);

  const hold = (side: 'left' | 'right') => ({
    onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      keysRef.current[side] = true;
    },
    onPointerUp: () => { keysRef.current[side] = false; },
    onPointerLeave: () => { keysRef.current[side] = false; },
    onPointerCancel: () => { keysRef.current[side] = false; },
  });

  return (
    <div className="piko-game">
      <div className="piko-game-hud">
        <span className="score">SCORE <b>{score}</b></span>
        <span className="piko-hearts" role="img" aria-label={`${lives} of 3 lives`}>
          {[0, 1, 2].map(i => (
            <svg key={i} viewBox="0 0 16 16" fill="currentColor" className={i >= lives ? 'lost' : undefined} aria-hidden="true">
              <path d={PIXEL_ICONS.heart} />
            </svg>
          ))}
        </span>
        <span className="best">BEST <b>{best}</b></span>
      </div>
      <div className="piko-game-stage" ref={stageRef}>
        <canvas
          ref={canvasRef}
          aria-label="Signal Catch game canvas"
          onPointerMove={event => {
            if (!runningRef.current || (event.buttons === 0 && event.pointerType === 'mouse')) return;
            const rect = event.currentTarget.getBoundingClientRect();
            playerXRef.current = Math.min(sizeRef.current.w - 22, Math.max(22, event.clientX - rect.left));
          }}
        />
        {phase !== 'playing' && (
          <div className="piko-game-overlay">
            <h3>{phase === 'idle' ? 'Signal Catch' : 'Game Over'}</h3>
            <p>{phase === 'idle'
              ? 'Catch lime bytes (+10), gold trophies (+50), and hearts. Dodge corrupted bugs.'
              : `Score: ${score} · Best: ${best}`}</p>
            <button type="button" className="piko-btn" onClick={start}>
              {phase === 'idle' ? 'Start game' : 'Play again'}
            </button>
          </div>
        )}
      </div>
      <div className="piko-game-controls">
        <span>← / → or A / D or drag</span>
        <div className="piko-game-pad">
          <button type="button" aria-label="Move left" {...hold('left')}>◄</button>
          <button type="button" aria-label="Move right" {...hold('right')}>►</button>
        </div>
      </div>
    </div>
  );
}
