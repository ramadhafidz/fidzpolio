'use client';

import { useEffect, useRef } from 'react';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const rippleTravelDuration = 1.45;
const rippleFadeDuration = 0.45;
const rippleDuration = rippleTravelDuration + rippleFadeDuration;
const pointerResponseSeconds = 0.12;
const idleResponseSeconds = 0.65;
const idleMotionDelayMs = 1_250;

type FieldPoint = {
  x: number;
  y: number;
  density: number;
  size: number;
};

type DrawBounds = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export function LedgerField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const effectCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const effectCanvas = effectCanvasRef.current;
    const host = canvas?.parentElement;
    const context = canvas?.getContext('2d');
    const effectContext = effectCanvas?.getContext('2d');
    if (!canvas || !effectCanvas || !host || !context || !effectContext) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const ink = getComputedStyle(host).getPropertyValue('--c-fg').trim() || '#111110';
    const accent = getComputedStyle(host).getPropertyValue('--c-accent').trim() || '#b52f1d';
    const frameInterval = 1000 / 60;
    let width = 0;
    let height = 0;
    let scale = 1;
    let frame = 0;
    let lastDrawAt = 0;
    let visible = true;
    let pointerX = 0;
    let pointerY = 0;
    let targetPointerX = 0;
    let targetPointerY = 0;
    let pointerInside = false;
    let lastPointerActivityAt = performance.now();
    let idleMotionStartedAt = lastPointerActivityAt;
    const stamps: { x: number; y: number; at: number; maxRadius: number }[] = [];
    let reducedMotionPulse: HTMLSpanElement | null = null;
    let rows: FieldPoint[][] = [];
    let columns = 0;
    let step = 34;
    let gridTop = 0;
    let pointMarks = new Uint32Array(0);
    let candidatePoints: FieldPoint[] = [];
    let candidateFrame = 0;
    let previousPointerBounds: DrawBounds | null = null;
    let previousStampBounds: DrawBounds[] = [];

    const drawBase = () => {
      rows = [];
      columns = 0;
      context.clearRect(0, 0, width, height);
      const mobile = width < 700;
      step = mobile ? 26 : 34;
      gridTop = step / 2;

      for (let y = gridTop; y < height; y += step) {
        const row: FieldPoint[] = [];
        for (let x = step / 2; x < width; x += step) {
          const density = mobile ? 0.42 : 0.08 + clamp((x / width - 0.2) * 1.5, 0, 0.92);
          const size = step * (0.24 + 0.18 * density);
          row.push({ x, y, density, size });
          context.globalAlpha = 0.09 * density;
          context.fillStyle = ink;
          context.fillRect(x - size / 2, y - size / 2, size, size);
        }
        if (row.length) {
          columns = row.length;
          rows.push(row);
        }
      }
      pointMarks = new Uint32Array(rows.length * columns);
      candidatePoints = [];
      candidateFrame = 0;
      context.globalAlpha = 1;
    };

    const boundsAround = (x: number, y: number, radius: number): DrawBounds => {
      const left = clamp(x - radius, 0, width);
      const top = clamp(y - radius, 0, height);
      const right = clamp(x + radius, 0, width);
      const bottom = clamp(y + radius, 0, height);
      return { x: left, y: top, width: right - left, height: bottom - top };
    };

    const maxDistanceToCorner = (x: number, y: number) => Math.max(
      Math.hypot(x, y),
      Math.hypot(width - x, y),
      Math.hypot(x, height - y),
      Math.hypot(width - x, height - y),
    );

    const pulseClick = (x: number, y: number, maxRadius: number) => {
      if (reducedMotion.matches && reducedMotionPulse) {
        reducedMotionPulse.remove();
        reducedMotionPulse = null;
      }
      const ring = document.createElement('span');
      ring.className = 'ledger-field__click-pulse';
      const position = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      ring.style.width = `${Math.ceil((reducedMotion.matches ? 20 : maxRadius) * 2)}px`;
      ring.style.transform = `${position} scale(${reducedMotion.matches ? 1 : 0})`;
      ring.style.opacity = reducedMotion.matches ? '0.85' : '0.78';
      host.append(ring);
      if (reducedMotion.matches || typeof ring.animate !== 'function') {
        reducedMotionPulse = ring;
        return;
      }
      const animation = ring.animate(
        [
          { transform: `${position} scale(0)`, opacity: 0.78 },
          { transform: `${position} scale(1)`, opacity: 0 },
        ],
        { duration: rippleDuration * 1000, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' },
      );
      animation.onfinish = () => ring.remove();
    };

    const collectPoints = (bounds: DrawBounds | null) => {
      if (!bounds || !columns || !rows.length) return;
      const firstRow = clamp(Math.ceil((bounds.y - gridTop) / step), 0, rows.length - 1);
      const lastRow = clamp(Math.floor((bounds.y + bounds.height - gridTop) / step), 0, rows.length - 1);
      const firstColumn = clamp(Math.ceil((bounds.x - step / 2) / step), 0, columns - 1);
      const lastColumn = clamp(Math.floor((bounds.x + bounds.width - step / 2) / step), 0, columns - 1);
      if (firstRow > lastRow || firstColumn > lastColumn) return;

      for (let rowIndex = firstRow; rowIndex <= lastRow; rowIndex += 1) {
        for (let columnIndex = firstColumn; columnIndex <= lastColumn; columnIndex += 1) {
          const pointIndex = rowIndex * columns + columnIndex;
          if (pointMarks[pointIndex] === candidateFrame) continue;
          pointMarks[pointIndex] = candidateFrame;
          candidatePoints.push(rows[rowIndex][columnIndex]);
        }
      }
    };

    const draw = (time: number) => {
      if (!width || !height) return;

      const reduced = reducedMotion.matches;
      const mobile = width < 700;
      const deltaSeconds = lastDrawAt
        ? clamp((time - lastDrawAt) / 1000, 0, 0.05)
        : frameInterval / 1000;
      const activeStamps = reduced
        ? []
        : stamps.filter((entry) => time - entry.at < rippleDuration * 1000);
      const idleDrift = !pointerInside || (time - lastPointerActivityAt > idleMotionDelayMs && activeStamps.length === 0);
      const idleTime = Math.max(0, time - idleMotionStartedAt);
      const idleX = width * (0.5 + 0.36 * Math.sin(idleTime / 5600) + 0.08 * Math.sin(idleTime / 3300));
      const idleY = height * (0.5 + 0.24 * Math.sin(idleTime / 9200) + 0.05 * Math.sin(idleTime / 4100));
      const focusTargetX = idleDrift ? idleX : targetPointerX;
      const focusTargetY = idleDrift ? idleY : targetPointerY;
      const responseSeconds = idleDrift ? idleResponseSeconds : pointerResponseSeconds;
      const follow = 1 - Math.exp(-deltaSeconds / responseSeconds);
      if (!reduced) {
        pointerX += (focusTargetX - pointerX) * follow;
        pointerY += (focusTargetY - pointerY) * follow;
      }
      const fieldActive = !reduced;
      const focusRadius = mobile ? 220 : 440;
      // Match the reference's red center and outer field proportions.
      const focusCoreRadius = mobile ? 160 : 350;
      const focusLimitSq = focusRadius * focusRadius;
      const focusCoreLimitSq = focusCoreRadius * focusCoreRadius;
      const stampBand = mobile ? 118 : 168;
      const pointerBounds = fieldActive ? boundsAround(pointerX, pointerY, focusRadius) : null;

      if (previousPointerBounds) {
        effectContext.clearRect(
          previousPointerBounds.x,
          previousPointerBounds.y,
          previousPointerBounds.width,
          previousPointerBounds.height,
        );
      }
      for (const bounds of previousStampBounds) {
        effectContext.clearRect(bounds.x, bounds.y, bounds.width, bounds.height);
      }
      const stampBounds = activeStamps.map((entry) => {
        const age = Math.max(0, (time - entry.at) / 1000);
        const progress = clamp(age / rippleTravelDuration, 0, 1);
        const smooth = progress * progress * (3 - 2 * progress);
        return boundsAround(entry.x, entry.y, smooth * entry.maxRadius + stampBand);
      });
      previousPointerBounds = pointerBounds;
      previousStampBounds = stampBounds;

      if (reduced) {
        effectContext.globalAlpha = 1;
        return;
      }

      candidatePoints = [];
      candidateFrame += 1;
      if (candidateFrame === 0xffffffff) {
        pointMarks.fill(0);
        candidateFrame = 1;
      }
      collectPoints(pointerBounds);
      for (const bounds of stampBounds) collectPoints(bounds);

      for (const point of candidatePoints) {
        const dx = point.x - pointerX;
        const dy = point.y - pointerY;
        const distanceSq = dx * dx + dy * dy;
        const focusFalloff = fieldActive && distanceSq < focusLimitSq
          ? 1 - distanceSq / focusLimitSq
          : 0;
        const focus = focusFalloff * focusFalloff;
        const coreFalloff = fieldActive && distanceSq < focusCoreLimitSq
          ? 1 - distanceSq / focusCoreLimitSq
          : 0;
        const focusCore = coreFalloff * coreFalloff;
        let ripple = 0;
        for (const entry of activeStamps) {
          const age = Math.max(0, (time - entry.at) / 1000);
          const progress = clamp(age / rippleTravelDuration, 0, 1);
          const smooth = progress * progress * (3 - 2 * progress);
          const fade = clamp((age - rippleTravelDuration) / rippleFadeDuration, 0, 1);
          const strength = 1 - fade * fade * (3 - 2 * fade);
          const radius = smooth * entry.maxRadius;
          const innerSq = Math.max(0, radius - stampBand) ** 2;
          const outerSq = (radius + stampBand) ** 2;
          const stampDx = point.x - entry.x;
          const stampDy = point.y - entry.y;
          const stampDistanceSq = stampDx * stampDx + stampDy * stampDy;
          if (stampDistanceSq >= innerSq && stampDistanceSq <= outerSq) {
            const ringDistance = Math.sqrt(stampDistanceSq) - radius;
            const rippleSpread = mobile ? 5000 : 8000;
            ripple = Math.max(ripple, Math.exp(-(ringDistance * ringDistance) / rippleSpread) * strength);
          }
        }
        if (focus < 0.025 && ripple < 0.025) continue;

        const alpha = Math.min(1, 0.76 * focus + 0.72 * ripple);
        const isDot = focusCore > 0.6 || ripple > 0.45;
        const size = Math.min(
          point.size + (mobile ? 12 : 15) * focus + (mobile ? 6 : 7) * ripple,
          mobile ? (isDot ? 22 : 17) : (isDot ? 26 : 22),
        );
        effectContext.globalAlpha = alpha;
        if (focusCore > 0.6 || ripple > 0.45) {
          effectContext.fillStyle = accent;
          effectContext.beginPath();
          effectContext.arc(point.x, point.y, size / 2, 0, Math.PI * 2);
          effectContext.fill();
        } else {
          effectContext.fillStyle = ink;
          if (focus > 0.08 || ripple > 0.08) {
            effectContext.save();
            effectContext.translate(point.x, point.y);
            effectContext.rotate(focus * Math.PI / 4 + ripple * Math.PI / 2);
            effectContext.fillRect(-size / 2, -size / 2, size, size);
            effectContext.restore();
          } else {
            effectContext.fillRect(point.x - size / 2, point.y - size / 2, size, size);
          }
        }
      }

      effectContext.globalAlpha = 1;
    };

    const render = (time: number) => {
      frame = 0;
      if (!visible || document.hidden) return;
      if (lastDrawAt && time - lastDrawAt < frameInterval) {
        frame = requestAnimationFrame(render);
        return;
      }

      draw(time);
      lastDrawAt = time;
      while (stamps.length && time - stamps[0].at >= rippleDuration * 1000) stamps.shift();
      if (stamps.length || (visible && !reducedMotion.matches)) frame = requestAnimationFrame(render);
    };

    const schedule = () => {
      if (!visible || document.hidden || frame) return;
      frame = requestAnimationFrame(render);
    };

    const resize = () => {
      const bounds = host.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      if (!pointerInside) {
        pointerX = targetPointerX = width / 2;
        pointerY = targetPointerY = height / 2;
      }
      idleMotionStartedAt = performance.now();
      scale = Math.min(window.devicePixelRatio || 1, 1.25);
      for (const target of [canvas, effectCanvas]) {
        target.width = Math.round(width * scale);
        target.height = Math.round(height * scale);
      }
      context.setTransform(scale, 0, 0, scale, 0, 0);
      effectContext.setTransform(scale, 0, 0, scale, 0, 0);
      effectContext.font = '9px monospace';
      previousPointerBounds = null;
      previousStampBounds = [];
      drawBase();
      lastDrawAt = 0;
      schedule();
    };

    const localPoint = (event: MouseEvent) => {
      const bounds = host.getBoundingClientRect();
      return {
        x: clamp(event.clientX - bounds.left, 0, width),
        y: clamp(event.clientY - bounds.top, 0, height),
      };
    };

    const movePointer = (event: PointerEvent) => {
      if (reducedMotion.matches) return;
      const point = localPoint(event);
      if (!pointerInside) {
        pointerX = point.x;
        pointerY = point.y;
      }
      targetPointerX = point.x;
      targetPointerY = point.y;
      lastPointerActivityAt = performance.now();
      pointerInside = true;
      schedule();
    };

    const markClick = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('a, button, input, textarea, select')) return;
      const point = localPoint(event);
      lastPointerActivityAt = performance.now();
      const maxRadius = maxDistanceToCorner(point.x, point.y);
      pulseClick(point.x, point.y, maxRadius);
      if (reducedMotion.matches) return;
      if (!pointerInside) {
        pointerX = point.x;
        pointerY = point.y;
      }
      targetPointerX = point.x;
      targetPointerY = point.y;
      pointerInside = true;
      stamps.push({ ...point, at: performance.now(), maxRadius });
      schedule();
    };

    const leavePointer = () => {
      pointerInside = false;
      schedule();
    };
    const visibilityChange = () => {
      if (document.hidden && frame) cancelAnimationFrame(frame);
      frame = 0;
      schedule();
    };
    const motionChange = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      pointerInside = false;
      if (reducedMotion.matches) stamps.length = 0;
      reducedMotionPulse?.remove();
      reducedMotionPulse = null;
      schedule();
    };

    const resizeObserver = new ResizeObserver(resize);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible && frame) cancelAnimationFrame(frame);
      frame = 0;
      schedule();
    });
    resizeObserver.observe(host);
    intersectionObserver.observe(host);
    host.addEventListener('pointermove', movePointer, { passive: true });
    host.addEventListener('click', markClick);
    host.addEventListener('pointerleave', leavePointer, { passive: true });
    document.addEventListener('visibilitychange', visibilityChange);
    reducedMotion.addEventListener('change', motionChange);
    resize();

    return () => {
      if (frame) cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      host.removeEventListener('pointermove', movePointer);
      host.removeEventListener('click', markClick);
      host.removeEventListener('pointerleave', leavePointer);
      document.removeEventListener('visibilitychange', visibilityChange);
      reducedMotion.removeEventListener('change', motionChange);
      reducedMotionPulse?.remove();
    };
  }, []);

  return (
    <>
      <canvas className="ledger-field__canvas" ref={canvasRef} aria-hidden="true" />
      <canvas className="ledger-field__effects" ref={effectCanvasRef} aria-hidden="true" />
    </>
  );
}
