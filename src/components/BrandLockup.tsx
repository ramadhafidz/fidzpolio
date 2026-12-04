'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';

const morphDuration = 560;
const rotationDuration = 620;
const idleDuration = 750;
const circlePathData = 'M50 0 A50 50 0 1 1 49.999 0 Z';
const sampleCount = 120;

type Point = { x: number; y: number };

const ease = (value: number) => value < 0.5
  ? 4 * value * value * value
  : 1 - Math.pow(-2 * value + 2, 3) / 2;

const samplePath = (path: SVGPathElement): Point[] => {
  const length = path.getTotalLength();
  return Array.from({ length: sampleCount }, (_, index) => {
    const point = path.getPointAtLength(length * index / sampleCount);
    return { x: point.x, y: point.y };
  });
};

const toPathData = (points: Point[]) => `M${points
  .map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`)
  .join(' L')} Z`;

export function BrandLockup() {
  const linkRef = useRef<HTMLAnchorElement>(null);
  const markRef = useRef<SVGSVGElement>(null);
  const groupRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const link = linkRef.current;
    const svg = markRef.current;
    const group = groupRef.current;
    if (!link || !svg || !group) return;

    const paths = Array.from(group.querySelectorAll<SVGPathElement>('[data-morph]'));
    if (paths.length !== 4) return;

    const originalData = paths.map((path) => path.getAttribute('d') ?? '');
    const starts = paths.map(samplePath);
    const helper = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    helper.setAttribute('d', circlePathData);
    helper.setAttribute('fill', 'none');
    svg.append(helper);
    const ends = samplePath(helper);
    helper.remove();
    const circleData = toPathData(ends);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    let morph = 0;
    let rotation = 0;
    let active = false;
    let pointerActive = false;
    let focusActive = false;
    let frame = 0;
    let timer: number | null = null;
    let generation = 0;

    const renderMorph = () => {
      const amount = ease(morph);
      paths.forEach((path, pathIndex) => {
        if (morph <= 0) {
          path.setAttribute('d', originalData[pathIndex]);
          return;
        }
        if (morph >= 1) {
          path.setAttribute('d', circleData);
          return;
        }
        path.setAttribute('d', toPathData(starts[pathIndex].map((start, pointIndex) => ({
          x: start.x + (ends[pointIndex].x - start.x) * amount,
          y: start.y + (ends[pointIndex].y - start.y) * amount,
        }))));
      });
    };

    const renderRotation = () => group.setAttribute('transform', `rotate(${rotation} 130 130)`);

    const cancel = () => {
      generation += 1;
      cancelAnimationFrame(frame);
      if (timer !== null) window.clearTimeout(timer);
      timer = null;
      return generation;
    };

    const tweenRotation = (
      from: number,
      to: number,
      duration: number,
      token: number,
      done?: () => void,
    ) => {
      const start = performance.now();
      const tick = (now: number) => {
        if (token !== generation) return;
        const progress = Math.min(1, (now - start) / duration);
        rotation = from + (to - from) * ease(progress);
        renderRotation();
        if (progress < 1) frame = requestAnimationFrame(tick);
        else done?.();
      };
      frame = requestAnimationFrame(tick);
    };

    const loop = (token: number) => {
      if (token !== generation || !active || reducedMotion.matches) return;
      tweenRotation(rotation, rotation + 90, rotationDuration, token, () => {
        if (token !== generation || !active) return;
        timer = window.setTimeout(() => {
          timer = null;
          loop(token);
        }, idleDuration);
      });
    };

    const enter = () => {
      if (active || reducedMotion.matches) return;
      active = true;
      const token = cancel();
      const fromMorph = morph;
      const fromRotation = rotation;
      const start = performance.now();
      const tick = (now: number) => {
        if (token !== generation) return;
        const morphProgress = Math.min(1, (now - start) / morphDuration);
        const rotationProgress = Math.min(1, (now - start) / rotationDuration);
        morph = fromMorph + (1 - fromMorph) * ease(morphProgress);
        rotation = fromRotation + 90 * ease(rotationProgress);
        renderMorph();
        renderRotation();
        if (morphProgress < 1 || rotationProgress < 1) frame = requestAnimationFrame(tick);
        else {
          morph = 1;
          rotation = fromRotation + 90;
          renderMorph();
          renderRotation();
          loop(token);
        }
      };
      frame = requestAnimationFrame(tick);
    };

    const leave = () => {
      if (!active && morph === 0) return;
      active = false;
      const token = cancel();
      const fromMorph = morph;
      const fromRotation = rotation;
      const remainder = ((fromRotation % 360) + 360) % 360;
      const target = remainder > 180 ? fromRotation + 360 - remainder : fromRotation - remainder;
      const start = performance.now();
      const tick = (now: number) => {
        if (token !== generation) return;
        const progress = Math.min(1, (now - start) / morphDuration);
        const eased = ease(progress);
        morph = fromMorph * (1 - eased);
        rotation = fromRotation + (target - fromRotation) * eased;
        renderMorph();
        renderRotation();
        if (progress < 1) frame = requestAnimationFrame(tick);
        else {
          morph = 0;
          rotation = target;
          renderMorph();
          renderRotation();
        }
      };
      frame = requestAnimationFrame(tick);
    };

    const onPointerEnter = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      pointerActive = true;
      enter();
    };
    const onPointerLeave = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      pointerActive = false;
      if (!focusActive) leave();
    };
    const onFocus = () => {
      focusActive = true;
      enter();
    };
    const onBlur = () => {
      focusActive = false;
      if (!pointerActive) leave();
    };
    const onMotionChange = () => {
      if (reducedMotion.matches) {
        cancel();
        active = false;
        morph = 0;
        rotation = Math.round(rotation / 360) * 360;
        renderMorph();
        renderRotation();
      } else if (pointerActive || focusActive) {
        active = false;
        enter();
      }
    };

    renderMorph();
    renderRotation();
    link.addEventListener('pointerenter', onPointerEnter);
    link.addEventListener('pointerleave', onPointerLeave);
    link.addEventListener('focus', onFocus);
    link.addEventListener('blur', onBlur);
    reducedMotion.addEventListener('change', onMotionChange);

    return () => {
      cancel();
      link.removeEventListener('pointerenter', onPointerEnter);
      link.removeEventListener('pointerleave', onPointerLeave);
      link.removeEventListener('focus', onFocus);
      link.removeEventListener('blur', onBlur);
      reducedMotion.removeEventListener('change', onMotionChange);
    };
  }, []);

  return (
    <Link className="brand" href="/" aria-label="fidzpolio, home" ref={linkRef}>
      <svg
        aria-hidden="true"
        className="brand__mark"
        focusable="false"
        ref={markRef}
        viewBox="0 0 260 260"
      >
        <g ref={groupRef}>
          <g transform="translate(20 20)">
            <path className="brand__part--ink" data-morph="true" d="M0 100 A100 100 0 0 1 100 0 V100 Z" />
          </g>
          <g transform="translate(140 20)">
            <path className="brand__part--accent" data-morph="true" d="M0 0 H100 A100 100 0 0 1 0 100 Z" />
          </g>
          <g transform="translate(20 140)">
            <path className="brand__part--accent" data-morph="true" d="M0 0 H100 V100 H0 Z" />
          </g>
          <g transform="translate(140 140)">
            <path className="brand__part--ink" data-morph="true" d="M0 0 H100 A100 100 0 0 1 0 100 Z" />
          </g>
        </g>
      </svg>
      <span className="brand__wordmark">fidzpolio<span className="brand__period" aria-hidden="true">.</span></span>
    </Link>
  );
}
