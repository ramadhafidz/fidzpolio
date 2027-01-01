'use client';

import { useEffect, useRef } from 'react';
import { Mascot, mascot, pixelStem } from '@/components/Mascot';
import styles from './TerminalWidgets.module.css';

const GLYPHS = '01アイウエオカキクケコサシスセソタチツテトナニヌネノ{}[]<>/$#';

export function MatrixRain({ onStop }: { onStop: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stopRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    stopRef.current?.focus({ preventScroll: true });
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    const fontSize = 13;
    let width = 0;
    let height = 0;
    let drops: number[] = [];
    let raf = 0;
    let last = 0;

    function step() {
      ctx!.fillStyle = 'rgba(7, 13, 6, 0.14)';
      ctx!.fillRect(0, 0, width, height);
      ctx!.font = `500 ${fontSize}px monospace`;
      for (let i = 0; i < drops.length; i++) {
        const ch = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        const x = i * fontSize + 2;
        const y = drops[i] * fontSize;
        ctx!.fillStyle = '#e8ffc0';
        ctx!.fillText(ch, x, y);
        ctx!.fillStyle = '#a3e635';
        if (y - fontSize > 0) ctx!.fillText(GLYPHS[Math.floor(Math.random() * GLYPHS.length)], x, y - fontSize);
        if (y > height && Math.random() > 0.94) drops[i] = 0;
        drops[i] += 1;
      }
    }

    function resize() {
      const parent = canvas!.parentElement;
      if (!parent) return;
      if (!parent.clientWidth || !parent.clientHeight) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas!.width = width * dpr;
      canvas!.height = height * dpr;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cols = Math.max(8, Math.floor(width / fontSize));
      drops = Array.from({ length: cols }, (_, i) => ((i * 7) % Math.max(6, Math.floor(height / fontSize))) + 1);
      ctx!.fillStyle = '#070d06';
      ctx!.fillRect(0, 0, width, height);
      if (motion.matches) {
        // Re-draw static readable frame after every resize when motion is reduced.
        for (let frame = 0; frame < 18; frame++) step();
      }
    }

    function loop(now: number) {
      if (now - last >= 55) {
        last = now;
        step();
      }
      raf = requestAnimationFrame(loop);
    }

    function syncPlayback() {
      cancelAnimationFrame(raf);
      if (visible && !document.hidden && !motion.matches) raf = requestAnimationFrame(loop);
    }

    function changeMotion() {
      resize();
      syncPlayback();
    }

    const size = new ResizeObserver(resize);
    if (canvas.parentElement) size.observe(canvas.parentElement);
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    });
    visibility.observe(canvas);
    motion.addEventListener('change', changeMotion);
    document.addEventListener('visibilitychange', syncPlayback);
    return () => {
      cancelAnimationFrame(raf);
      size.disconnect();
      visibility.disconnect();
      motion.removeEventListener('change', changeMotion);
      document.removeEventListener('visibilitychange', syncPlayback);
    };
  }, []);

  return (
    <div className={styles.matrix}>
      <canvas ref={canvasRef} role="img" aria-label="Matrix rain animation. Press Stop or Escape to exit." onClick={onStop} />
      <button ref={stopRef} type="button" className={styles.stop} onClick={onStop}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing || event.metaKey || event.altKey) return;
          if (event.key === 'Escape' || event.key === 'q' || (event.ctrlKey && event.key === 'c')) {
            event.preventDefault();
            event.stopPropagation();
            onStop();
          }
        }}>Stop [Esc]</button>
    </div>
  );
}

export function PikoSay({ message }: { message: string }) {
  return (
    <div className={styles.pikosay}>
      <div className={styles.bubble}>{message}</div>
      <div className={styles.bubbleTail} aria-hidden="true">╲</div>
      <div className={styles.spriteRow}>
        <svg className={styles.sprite} viewBox="328 -2 84 90" fill="currentColor" aria-hidden="true">
          <Mascot pixel />
        </svg>
      </div>
    </div>
  );
}

export function SuspiciousPiko({ message }: { message: string }) {
  return (
    <div className={styles.suspectRow}>
      <svg className={styles.suspectSprite} viewBox="328 -2 84 90" fill="currentColor" aria-hidden="true">
        <path d={pixelStem} />
        <rect x="387" y="3" width="18" height="18" fill="var(--c-accent)" />
        <path d={mascot.byte} />
        <g className={styles.suspectEyes} fill="var(--c-bg)">
          <rect x="359" y="43" width="12" height="16" />
          <rect x="379" y="43" width="12" height="16" />
        </g>
      </svg>
      <span>{message}</span>
    </div>
  );
}
