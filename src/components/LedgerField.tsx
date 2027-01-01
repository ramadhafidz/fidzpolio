'use client';

import { useEffect, useRef } from 'react';
import { createLedgerIntro, fieldReadyMs, introDurationMs, introWakeMs } from './ledgerIntro';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const smoothStep = (value: number) => {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};
const easeOutBack = (value: number) => {
  const t = clamp(value, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
};
const softCap = (value: number, ceiling: number, softness: number) => {
  const threshold = ceiling - softness;
  return value <= threshold ? value : ceiling - softness * Math.exp(-(value - threshold) / softness);
};
const hexToRgb = (color: string): [number, number, number] => {
  const value = color.replace('#', '');
  const normalized = value.length === 3 ? value.split('').map((digit) => digit + digit).join('') : value;
  if (!/^[\da-f]{6}$/i.test(normalized)) return [16, 16, 20];
  return [0, 2, 4].map((index) => Number.parseInt(normalized.slice(index, index + 2), 16)) as [number, number, number];
};
const mixColor = (from: [number, number, number], to: [number, number, number], amount: number) =>
  `rgb(${from.map((channel, index) => Math.round(channel + (to[index] - channel) * amount)).join(' ')})`;
const rippleSpeed = 480;
const rippleTravelDuration = 2.55;
const rippleMaxRadius = rippleSpeed * rippleTravelDuration;
const rippleDuration = rippleTravelDuration;
const glyphFadeInDuration = 0.42;
const glyphHoldUntil = 2.05;
const glyphDuration = 2.85;
const glyphPatterns: Record<string, string[]> = {
  lightbulb: [
    '..###..',
    '.#...#.',
    '#..#..#',
    '#.....#',
    '.#...#.',
    '..###..',
    '..###..',
    '...#...',
  ],
  bug: [
    '..#...#..',
    '...#.#...',
    '..#####..',
    '.#.#.#.#.',
    '#########',
    '#.##.##.#',
    '#.#...#.#',
  ],
  terminal: [
    '.#.......',
    '..#......',
    '...#.....',
    '..#......',
    '.#..####.',
  ],
  check: [
    '.......#.',
    '......##.',
    '#....##..',
    '##..##...',
    '.####....',
    '..##.....',
  ],
};
const clickSqueezeDuration = 0.065;
const clickGrowDuration = 0.34;
const clickReleaseDuration = 0.2;
const clickPulseDuration = clickSqueezeDuration + clickGrowDuration + clickReleaseDuration;
const pointerResponseSeconds = 0.22;
const idleResponseSeconds = 0.65;
const idleMotionDelayMs = 1_250;
const chatSpeed = 0.25;
const chatTransitionMs = 320;
const chatSelector = 'dialog[aria-labelledby="chat-title"]';

// Close the pixel cutouts before rounding the corners into a smooth disc.
function drawCell(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, blend: number) {
  const half = size / 2;
  const split = 0.28;
  ctx.beginPath();
  if (blend < split) {
    const inset = size * 0.18 * (1 - smoothStep(blend / split));
    ctx.rect(x - half + inset, y - half, size - 2 * inset, size);
    ctx.rect(x - half, y - half + inset, size, size - 2 * inset);
  } else {
    const radius = half * smoothStep((blend - split) / (1 - split));
    ctx.roundRect(x - half, y - half, size, size, radius);
  }
  ctx.fill();
}

type FieldPoint = {
  x: number;
  y: number;
  baseAlpha: number;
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

    let homeX = 0;
    let homeY = 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const style = getComputedStyle(host);
    const ink = style.getPropertyValue('--c-fg').trim();
    const inkRgb = hexToRgb(ink);
    const accent = style.getPropertyValue('--c-accent').trim();
    const accentRgb = hexToRgb(accent);
    const limeRgb = hexToRgb(style.getPropertyValue('--c-lime').trim());
    let width = 0;
    let height = 0;
    let scale = 1;
    let frame = 0;
    let lastDrawAt = 0;
    let visible = true;
    let chatOpen = !!document.querySelector(`${chatSelector}:modal`);
    let covered = !!document.querySelector(`dialog:modal:not(${chatSelector})`);
    let chatBlend = chatOpen ? 1 : 0;
    let fieldTime = 0;
    let intro: ReturnType<typeof createLedgerIntro> | undefined;
    let introStart: number | undefined;
    const interrupts = ['pointerdown', 'keydown', 'wheel', 'scroll', 'focusin', 'pagehide'];
    const finishIntro = () => {
      const hadIntro = !!intro;
      host.dataset.intro = 'done';
      delete document.documentElement.dataset.wake;
      canvas.style.visibility = '';
      for (const event of interrupts) window.removeEventListener(event, finishIntro, true);
      if (!hadIntro) return;
      intro = undefined;
      effectContext.clearRect(0, 0, width, height);
      restoreInactiveCells();
      previousPointerBounds = null;
      previousStampBounds = [];
      previousGlyphBounds = null;
    };
    let pointerX = 0;
    let pointerY = 0;
    let targetPointerX = 0;
    let targetPointerY = 0;
    let pointerInside = false;
    let intensity = 0;
    let lastPointerActivityAt = 0;
    let idleMotionStartedAt = 0;
    const stamps: { x: number; y: number; at: number; maxRadius: number }[] = [];
    let activeGlyph: { name: string; at: number; cols: number; rows: number; offsets: [number, number][]; startCol: number; startRow: number; echoSent: boolean } | null = null;
    let rows: FieldPoint[][] = [];
    let columns = 0;
    let step = 34;
    let gridTop = 0;
    let pointMarks = new Uint32Array(0);
    let candidatePoints: FieldPoint[] = [];
    let candidateFrame = 0;
    let previousPointerBounds: DrawBounds | null = null;
    let previousStampBounds: DrawBounds[] = [];
    let previousGlyphBounds: DrawBounds | null = null;
    const glyphCells = new Map<FieldPoint, number>();

    const hiddenCells = new Set<FieldPoint>();
    const activeCells = new Set<FieldPoint>();

    const restoreInactiveCells = () => {
      for (const point of hiddenCells) {
        if (activeCells.has(point)) continue;
        context.globalAlpha = point.baseAlpha;
        drawCell(context, point.x, point.y, point.size, 0);
        hiddenCells.delete(point);
      }
      context.globalAlpha = 1;
    };

    const drawBase = () => {
      hiddenCells.clear();
      activeCells.clear();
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
          const baseAlpha = 0.015 * density;
          row.push({ x, y, baseAlpha, size });
          context.globalAlpha = baseAlpha;
          context.fillStyle = ink;
          drawCell(context, x, y, size, 0);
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

    // Expand dirty clears beyond dot centers so rotated/oversized cells never leave clipped edges.
    const clearEffectBounds = (bounds: DrawBounds) => {
      const pad = Math.ceil(step * 1.2) + 2;
      const left = Math.max(0, Math.floor(bounds.x - pad));
      const top = Math.max(0, Math.floor(bounds.y - pad));
      const right = Math.min(width, Math.ceil(bounds.x + bounds.width + pad));
      const bottom = Math.min(height, Math.ceil(bounds.y + bounds.height + pad));
      if (right > left && bottom > top) effectContext.clearRect(left, top, right - left, bottom - top);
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

    const draw = (time: number, deltaSeconds: number, reveal: number) => {
      if (!width || !height) return;

      const reduced = reducedMotion.matches;
      const mobile = width < 700;
      const activeStamps = reduced
        ? []
        : stamps.filter((entry) => time - entry.at < rippleDuration * 1000);
      const latestStamp = activeStamps[activeStamps.length - 1];
      const clickFollow = latestStamp && time - latestStamp.at < 260;
      const idleDrift = !pointerInside || (time - lastPointerActivityAt > idleMotionDelayMs && activeStamps.length === 0);
      const idleTime = Math.max(0, time - idleMotionStartedAt);
      const idleX = homeX + width * 0.08 * Math.sin(idleTime / 3300);
      const idleY = homeY + height * 0.08 * Math.sin(idleTime / 4100);
      const focusTargetX = idleDrift ? idleX : targetPointerX;
      const focusTargetY = idleDrift ? idleY : targetPointerY;
      const responseSeconds = idleDrift ? idleResponseSeconds : clickFollow ? 0.085 : pointerResponseSeconds;
      const follow = 1 - Math.exp(-deltaSeconds / responseSeconds);
      if (!reduced) {
        pointerX += (focusTargetX - pointerX) * follow;
        pointerY += (focusTargetY - pointerY) * follow;
      }
      const fieldActive = !reduced;
      // Keep the field quiet at rest and let it bloom around a moving pointer.
      intensity += ((idleDrift ? 0 : 1) - intensity) * follow;
      const focusRadius = (mobile ? 130 : 205) + intensity * (mobile ? 55 : 95);
      const focusCoreRadius = focusRadius * 0.8;
      const focusLimitSq = focusRadius * focusRadius;
      const focusCoreLimitSq = focusCoreRadius * focusCoreRadius;
      const stampBand = mobile ? 38 : 50;
      const rippleWobble = mobile ? 6 : 9;
      const clickTrail = rippleSpeed * clickPulseDuration;
      const pointerBounds = fieldActive ? boundsAround(pointerX, pointerY, focusRadius) : null;

      if (previousPointerBounds) clearEffectBounds(previousPointerBounds);
      if (previousGlyphBounds) clearEffectBounds(previousGlyphBounds);
      for (const bounds of previousStampBounds) clearEffectBounds(bounds);
      const stampBounds = activeStamps.map((entry) => {
        const age = Math.max(0, (time - entry.at) / 1000);
        const radius = Math.min(age * rippleSpeed, entry.maxRadius);
        return boundsAround(entry.x, entry.y, radius + stampBand + rippleWobble + clickTrail);
      });
      previousPointerBounds = pointerBounds;
      previousStampBounds = stampBounds;
      glyphCells.clear();
      let glyphBounds: DrawBounds | null = null;
      if (!reduced && activeGlyph && columns && rows.length) {
        const glyphAge = (time - activeGlyph.at) / 1000;
        if (glyphAge >= glyphDuration) {
          activeGlyph = null;
        } else {
          if (!activeGlyph.echoSent && glyphAge >= glyphHoldUntil) {
            activeGlyph.echoSent = true;
            const centerCol = activeGlyph.startCol + activeGlyph.cols / 2;
            const centerRow = activeGlyph.startRow + activeGlyph.rows / 2;
            stamps.push({
              x: step / 2 + centerCol * step,
              y: gridTop + centerRow * step,
              at: time,
              maxRadius: Math.min(width, height) * 0.65,
            });
          }
          const minX = step / 2 + activeGlyph.startCol * step - step;
          const minY = gridTop + activeGlyph.startRow * step - step;
          const maxX = step / 2 + (activeGlyph.startCol + activeGlyph.cols) * step + step;
          const maxY = gridTop + (activeGlyph.startRow + activeGlyph.rows) * step + step;
          glyphBounds = {
            x: clamp(minX, 0, width),
            y: clamp(minY, 0, height),
            width: clamp(maxX, 0, width) - clamp(minX, 0, width),
            height: clamp(maxY, 0, height) - clamp(minY, 0, height),
          };
          for (const [dc, dr] of activeGlyph.offsets) {
            const row = rows[activeGlyph.startRow + dr];
            const point = row?.[activeGlyph.startCol + dc];
            if (!point) continue;
            const stagger = (dc / Math.max(1, activeGlyph.cols - 1)) * 0.16;
            const fadeIn = smoothStep((glyphAge - stagger) / glyphFadeInDuration);
            const fadeOut = glyphAge > glyphHoldUntil
              ? 1 - smoothStep((glyphAge - glyphHoldUntil - stagger * 0.9) / (glyphDuration - glyphHoldUntil))
              : 1;
            const breathe = 0.9 + 0.1 * Math.sin(glyphAge * 5 - dc * 0.45 - dr * 0.3);
            const strength = fadeIn * fadeOut * breathe;
            if (strength > 0.02) glyphCells.set(point, strength);
          }
        }
      }
      previousGlyphBounds = glyphBounds;

      activeCells.clear();
      if (reduced) {
        restoreInactiveCells();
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
      collectPoints(glyphBounds);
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
        let rippleEnergy = 0;
        let clickScale = 1;
        let clickPulse = 0;
        let activePulseAt = -Infinity;
        for (const entry of activeStamps) {
          const age = Math.max(0, (time - entry.at) / 1000);
          const progress = clamp(age / rippleTravelDuration, 0, 1);
          const stampDx = point.x - entry.x;
          const stampDy = point.y - entry.y;
          const stampDistanceSq = stampDx * stampDx + stampDy * stampDy;
          const stampDistance = Math.sqrt(stampDistanceSq);
          const angle = Math.atan2(stampDy, stampDx);
          const waveDistortion = (
            0.55 * Math.sin(angle * 3 + age * 1.8)
            + 0.3 * Math.sin(angle * 5 - age * 1.25)
            + 0.15 * Math.sin(angle * 2 + age * 2.4)
          ) * rippleWobble * Math.sin(Math.PI * progress);
          const radius = clamp(age * rippleSpeed + waveDistortion, 0, entry.maxRadius);
          const innerSq = Math.max(0, radius - stampBand) ** 2;
          const outerSq = (radius + stampBand) ** 2;
          const strength = 1 - progress;
          if (stampDistanceSq >= innerSq && stampDistanceSq <= outerSq) {
            const ringDistance = Math.sqrt(stampDistanceSq) - radius;
            const rippleSpread = mobile ? 1300 : 1800;
            const wave = Math.exp(-(ringDistance * ringDistance) / rippleSpread) * strength;
            ripple = Math.max(ripple, wave);
            rippleEnergy += wave;
          }

          const waveArrival = Math.max(0, (stampDistance - stampBand * 1.4) / rippleSpeed);
          const pulseAge = age - waveArrival;
          if (stampDistance <= entry.maxRadius + stampBand && pulseAge >= 0 && pulseAge < clickPulseDuration) {
            const pulseAt = entry.at + waveArrival * 1000;
            if (pulseAt > activePulseAt) {
              activePulseAt = pulseAt;
              if (pulseAge < clickSqueezeDuration) {
                const squeeze = smoothStep(pulseAge / clickSqueezeDuration);
                clickScale = 1 - 0.38 * squeeze;
                clickPulse = 0;
              } else if (pulseAge < clickSqueezeDuration + clickGrowDuration) {
                const growProgress = (pulseAge - clickSqueezeDuration) / clickGrowDuration;
                const bounce = easeOutBack(growProgress);
                const overshoot = 0.08 * Math.sin(Math.PI * growProgress) ** 2;
                clickScale = 0.62 + 0.38 * bounce + overshoot;
                clickPulse = Math.max(0, bounce + overshoot);
              } else {
                const release = smoothStep((pulseAge - clickSqueezeDuration - clickGrowDuration) / clickReleaseDuration);
                clickScale = 1;
                clickPulse = 1 - release;
              }
            }
          }
        }
        const burst = clamp(rippleEnergy - ripple, 0, 1);
        const rippleImpact = clamp(ripple + burst * 0.24, 0, 1);
        const pulseImpact = smoothStep((clickPulse - 0.04) / 0.82);
        const glyph = glyphCells.get(point) ?? 0;
        if (focus < 0.025 && rippleImpact < 0.025 && pulseImpact < 0.025 && glyph < 0.025) continue;

        const baseEffectAlpha = Math.min(1, (0.12 + intensity * 0.64) * focus + 0.72 * ripple + 0.18 * burst + 0.42 * pulseImpact);
        const glyphTakesLead = glyph > 0.15;
        const alpha = glyphTakesLead ? Math.max(baseEffectAlpha, glyph * 0.96) : Math.max(baseEffectAlpha, glyph * 0.92);
        const focusDot = smoothStep((focusCore - 0.14) / 0.72);
        const rippleDot = smoothStep((rippleImpact - 0.14) / 0.72);
        const dotBlend = glyphTakesLead ? 1 : Math.max(focusDot, rippleDot, pulseImpact, glyph);
        const focusSize = point.size + (mobile ? 9 : 11) * focus;
        const clickGrowth = step * (mobile ? 0.55 : 0.47);
        const clickExpansion = clickGrowth * clickPulse;
        const waveExpansion = clickGrowth * rippleImpact + step * 0.07 * burst;
        const glyphSize = point.size + step * (mobile ? 0.46 : 0.42) * glyph;
        const rawSize = glyphTakesLead ? Math.max(glyphSize, focusSize * 0.9) : Math.max(focusSize + (clickExpansion + waveExpansion) * clickScale, glyphSize);
        const size = softCap(
          rawSize,
          step * 1.52,
          step * 0.18,
        );
        // Replace the static cell only once, keeping its opacity as the effect fades.
        activeCells.add(point);
        if (!hiddenCells.has(point)) {
          const pad = Math.ceil(point.size / 2) + 1;
          context.clearRect(point.x - pad, point.y - pad, pad * 2, pad * 2);
          hiddenCells.add(point);
        }
        effectContext.globalAlpha = reveal * (alpha + point.baseAlpha * (1 - alpha));
        effectContext.fillStyle = mixColor(inkRgb, accentRgb, dotBlend);
        effectContext.save();
        effectContext.translate(point.x, point.y);
        const shapeBlend = glyphTakesLead ? 0.12 : dotBlend;
        const angle = glyphTakesLead
          ? 0
          : focus * Math.PI / 4 + Math.max(rippleImpact, pulseImpact) * Math.PI / 2;
        effectContext.rotate(angle);
        drawCell(effectContext, 0, 0, size, shapeBlend);
        effectContext.restore();
      }

      restoreInactiveCells();
      effectContext.globalAlpha = 1;
    };

    const render = (now: number) => {
      frame = 0;
      if (!visible || covered || document.hidden) return;
      if (introStart === undefined) {
        const waking = document.documentElement.hasAttribute('data-wake');
        const wake = waking
          ? host.querySelector('.hero-piko')?.getAnimations()
              .find(animation => animation instanceof CSSAnimation && animation.animationName === 'piko-wake')
          : undefined;
        const wakeAge = Number(wake?.currentTime ?? 0);
        introStart = now + Math.max(0, introWakeMs - wakeAge);
        if (waking && wake && wakeAge < 1320 && !reducedMotion.matches && !location.hash && !window.scrollY &&
            document.activeElement === document.body && !chatOpen) {
          canvas.style.visibility = 'hidden';
          for (const event of interrupts) window.addEventListener(event, finishIntro, { capture: true, passive: true });
        } else finishIntro();
      }
      let age = now - introStart;
      if (host.dataset.intro !== 'done' && age >= introDurationMs) {
        finishIntro();
      } else if (age >= 0 && !host.dataset.intro) {
        intro = createLedgerIntro({
          ctx: effectContext, host, width, height, step,
          cells: rows.flat(), inkRgb, accentRgb, limeRgb, drawCell,
        });
        intensity = 0;
        // Anchor the canvas and CSS flash to the same frame, even on a slow first paint.
        introStart = now;
        age = 0;
        host.dataset.intro = 'playing';
      }
      const elapsed = lastDrawAt ? now - lastDrawAt : 1000 / 60;
      // At cruising speed the dimmed canvas only needs about 30 paints per second.
      if (chatOpen && chatBlend === 1 && lastDrawAt && elapsed < 1000 / 30 - 1 && !reducedMotion.matches) {
        frame = requestAnimationFrame(render);
        return;
      }
      lastDrawAt = now;
      // Integrate elapsed time so changing speed never rewinds the drift, glyphs or ripples.
      chatBlend = clamp(chatBlend + (chatOpen ? elapsed : -elapsed) / chatTransitionMs, 0, 1);
      const delta = elapsed * (1 - (1 - chatSpeed) * smoothStep(chatBlend));
      fieldTime += delta;
      if (intro) effectContext.clearRect(0, 0, width, height);
      // The intro supplies every cell until the last fragment lands. Ease in
      // the live field underneath as the assembled grid dims in place.
      if (intro && age >= fieldReadyMs && canvas.style.visibility) canvas.style.visibility = '';
      const reveal = intro ? smoothStep((age - fieldReadyMs) / (introDurationMs - fieldReadyMs)) : 1;
      if (host.dataset.intro && reveal > 0) draw(fieldTime, Math.min(delta / 1000, 0.05), reveal);
      intro?.(age);
      while (stamps.length && fieldTime - stamps[0].at >= rippleDuration * 1000) stamps.shift();
      if (!reducedMotion.matches) frame = requestAnimationFrame(render);
    };

    const schedule = () => {
      if (!visible || covered || document.hidden || frame) return;
      frame = requestAnimationFrame(render);
    };

    const resize = () => {
      const bounds = host.getBoundingClientRect();
      // Intro targets reference the live cells. Ignore same-size observer deliveries.
      if (intro && width === bounds.width && height === bounds.height) return;
      if (intro) finishIntro();
      width = bounds.width;
      height = bounds.height;
      homeX = width * 0.58;
      homeY = height * 0.34;
      if (!pointerInside) {
        pointerX = targetPointerX = homeX;
        pointerY = targetPointerY = homeY;
      }
      idleMotionStartedAt = fieldTime;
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
      previousGlyphBounds = null;
      activeGlyph = null;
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
      if (chatOpen || covered || reducedMotion.matches) return;
      const point = localPoint(event);
      targetPointerX = point.x;
      targetPointerY = point.y;
      lastPointerActivityAt = fieldTime;
      pointerInside = true;
      schedule();
    };

    const idea = host.querySelector<HTMLButtonElement>('.hero__idea');
    const handleIdeaBurst = (event: Event) => {
      if (chatOpen || covered || reducedMotion.matches || !columns || !rows.length) return;
      const detail = (event as CustomEvent<{ glyph?: string; clientX?: number; clientY?: number }>).detail ?? {};
      const bounds = host.getBoundingClientRect();
      const fallbackBox = idea?.getBoundingClientRect();
      const origin = {
        x: clamp((detail.clientX ?? (fallbackBox ? fallbackBox.left + fallbackBox.width / 2 : width / 2)) - bounds.left, 0, width),
        y: clamp((detail.clientY ?? (fallbackBox ? fallbackBox.top + fallbackBox.height / 2 : height / 2)) - bounds.top, 0, height),
      };
      const pattern = glyphPatterns[detail.glyph ?? 'lightbulb'] ?? glyphPatterns.lightbulb;
      const patternRows = pattern.length;
      const patternCols = pattern[0].length;
      const offsets: [number, number][] = [];
      for (let r = 0; r < patternRows; r += 1) {
        for (let c = 0; c < patternCols; c += 1) {
          if (pattern[r][c] === '#') offsets.push([c, r]);
        }
      }
      const mobile = width < 700;
      const anchorX = mobile ? width * 0.5 : width * 0.62;
      const anchorY = mobile ? height * 0.27 : homeY;
      const startCol = clamp(Math.round((anchorX - step / 2) / step - patternCols / 2), 0, Math.max(0, columns - patternCols));
      const startRow = clamp(Math.round((anchorY - gridTop) / step - patternRows / 2), 0, Math.max(0, rows.length - patternRows));
      activeGlyph = { name: detail.glyph ?? 'lightbulb', at: fieldTime, cols: patternCols, rows: patternRows, offsets, startCol, startRow, echoSent: false };
      targetPointerX = origin.x;
      targetPointerY = origin.y;
      lastPointerActivityAt = fieldTime;
      pointerInside = true;
      stamps.push({ ...origin, at: fieldTime, maxRadius: rippleMaxRadius });
      schedule();
    };
    const markClick = (event: MouseEvent) => {
      if (chatOpen || covered || reducedMotion.matches) return;
      if (event.target instanceof Element && event.target.closest('.hero__idea')) return;
      if (event.target instanceof Element && event.target.closest('a, button, input, textarea, select')) return;
      const point = localPoint(event);
      lastPointerActivityAt = fieldTime;
      // The stamp starts at the click immediately; let the hover field ease to it.
      targetPointerX = point.x;
      targetPointerY = point.y;
      pointerInside = true;
      stamps.push({ ...point, at: fieldTime, maxRadius: rippleMaxRadius });
      schedule();
    };

    const leavePointer = () => {
      pointerInside = false;
      schedule();
    };
    const visibilityChange = () => {
      if (introStart !== undefined && host.dataset.intro !== 'done' &&
          (!visible || document.hidden || reducedMotion.matches || covered)) finishIntro();
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      lastDrawAt = 0;
      schedule();
    };
    // Only Ask Piko leaves the field moving. Other modals pause it through their exit.
    const dialogChange = (event: Event) => {
      if (!(event.target instanceof HTMLDialogElement)) return;
      const update = () => {
        chatOpen = !!document.querySelector(`${chatSelector}:modal`);
        covered = !!document.querySelector(`dialog:modal:not(${chatSelector})`);
        if (chatOpen || covered) pointerInside = false;
        if (covered || !frame) visibilityChange();
      };
      if (event.target.open || event.target.matches(chatSelector)) update();
      else void Promise.allSettled(event.target.getAnimations().map(animation => animation.finished)).then(update);
    };
    const motionChange = () => {
      pointerInside = false;
      if (reducedMotion.matches) {
        stamps.length = 0;
        activeGlyph = null;
        previousPointerBounds = null;
        previousStampBounds = [];
        previousGlyphBounds = null;
        effectContext.clearRect(0, 0, width, height);
      }
      visibilityChange();
    };

    const resizeObserver = new ResizeObserver(resize);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      visibilityChange();
    });
    resizeObserver.observe(host);
    intersectionObserver.observe(host);
    host.addEventListener('pointermove', movePointer, { passive: true });
    host.addEventListener('click', markClick);
    host.addEventListener('idea-burst', handleIdeaBurst);
    host.addEventListener('pointerleave', leavePointer, { passive: true });
    document.addEventListener('visibilitychange', visibilityChange);
    document.addEventListener('toggle', dialogChange, true);
    reducedMotion.addEventListener('change', motionChange);
    resize();

    return () => {
      if (introStart !== undefined && host.dataset.intro !== 'done') finishIntro();
      visible = false;
      if (frame) cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      host.removeEventListener('pointermove', movePointer);
      host.removeEventListener('click', markClick);
      host.removeEventListener('idea-burst', handleIdeaBurst);
      host.removeEventListener('pointerleave', leavePointer);
      document.removeEventListener('visibilitychange', visibilityChange);
      document.removeEventListener('toggle', dialogChange, true);
      reducedMotion.removeEventListener('change', motionChange);
    };
  }, []);

  return (
    <>
      <canvas className="ledger-field__canvas" ref={canvasRef} aria-hidden="true" />
      <canvas className="ledger-field__effects" ref={effectCanvasRef} aria-hidden="true" />
    </>
  );
}
