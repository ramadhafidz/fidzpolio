'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type PointerEvent } from 'react';
import { useDiscovery } from './Discovery';
import { Mascot } from './Mascot';
import { columns, rows } from './portraitBurst';
import { deliverHeart, enablePhotobomb, revealColor, stopPortraitMotion } from './portraitMotion';

const noop = () => () => {};
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)');

export function AboutPortrait() {
  const { unlocked } = useDiscovery();
  const ready = useSyncExternalStore(noop, () => true, () => false);
  const art = useRef<HTMLDivElement>(null);
  const [color, setColor] = useState(false);
  const [hover, setHover] = useState(false);
  const [heart, setHeart] = useState<boolean | null>(null);
  const showHeart = heart ?? unlocked;

  useEffect(() => {
    if (unlocked) return enablePhotobomb(art.current!, reducedMotion());
  }, [unlocked]);

  useEffect(() => {
    const root = art.current!;
    const preference = reducedMotion();
    const cancel = () => stopPortraitMotion(root);
    preference.addEventListener('change', cancel);
    return () => {
      preference.removeEventListener('change', cancel);
      cancel();
    };
  }, []);

  function preview(event: PointerEvent<HTMLButtonElement>, enter: boolean) {
    // A connected mouse can hover even when the primary device is a touchscreen.
    if (event.pointerType !== 'mouse') return;
    if (!color && hover !== enter && !reducedMotion().matches) {
      revealColor(event.currentTarget, enter, event.clientX, event.clientY);
    }
    setHover(enter);
  }

  function toggleColor(event: MouseEvent<HTMLButtonElement>) {
    if (!event.detail) stopPortraitMotion(event.currentTarget);
    else if (!hover && !reducedMotion().matches) {
      revealColor(event.currentTarget, !color, event.clientX, event.clientY);
    }
    setColor(!color);
  }

  function toggleHeart(event: MouseEvent<HTMLButtonElement>) {
    const bubble = art.current!.querySelector<SVGSVGElement>('.portrait-bubble')!;
    if (!event.detail) stopPortraitMotion(bubble);
    else if (!reducedMotion().matches) deliverHeart(bubble, !showHeart);
    setHeart(!showHeart);
  }

  return (
    <div className="portrait">
      <svg width="0" height="0" aria-hidden="true">
        <clipPath id="portrait-assembly" clipPathUnits="objectBoundingBox">
          <path transform={`scale(${1 / columns} ${1 / rows})`} />
        </clipPath>
        {/* Key the neutral studio backdrop in sRGB. Keep the warm skin tones
            and dark hair, with fractional alpha at the silhouette. */}
        <filter id="studio-cutout" colorInterpolationFilters="sRGB">
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  10 -5 -10 3 0" />
        </filter>
      </svg>
      <span className="portrait-seed" aria-hidden="true">
        <svg viewBox="320 1 100 100" fill="currentColor">
          <Mascot pixel />
          <path data-fuse="" fill="var(--c-lime)" d="M392 -7h5v7h-5zM408 1h7v5h-7zM411 16h6v5h-6zM381 1h5v5h-5z" />
        </svg>
      </span>
      <svg className="portrait-burst" viewBox={`0 0 ${columns} ${rows}`} preserveAspectRatio="none" aria-hidden="true">
        <g data-flash="" fill="var(--c-lime)">
          <path d="M6 2h1v2h1V3h2v1H9v1h2v2H9v1h1v1H8V8H7v2H6V8H5v1H3V8h1V7H2V5h2V4H3V3h2v1h1Z" />
          <path fill="var(--gold)" d="M6 4h1v1h2v2H7v1H6V7H4V5h2Z" />
          <path fill="var(--c-bg)" d="M5.5 5h2v2h-2Z" />
        </g>
        <path data-pieces="" fill="var(--c-fg)" />
        <path data-pieces="" fill="var(--c-accent)" />
        <path data-pieces="" fill="var(--c-lime)" />
      </svg>
      <div className="portrait-art" ref={art}>
        <svg className="portrait-bubble" data-heart={showHeart} viewBox="0 0 100 94" shapeRendering="crispEdges" aria-hidden="true">
          <defs>
            <pattern id="portrait-dots" width="3" height="3" patternUnits="userSpaceOnUse">
              <rect width="1" height="1" fill="var(--c-bg)" opacity=".15" />
            </pattern>
            <path id="portrait-frame" d="M12 22H88V26H94V32H98V74H94V80H88V84H80V94H74V90H68V84H12V80H6V74H2V32H6V26H12Z" />
          </defs>
          <use href="#portrait-frame" fill="var(--c-accent)" />
          <use href="#portrait-frame" fill="url(#portrait-dots)" />
          <g fill="var(--c-lime)">
            <path data-star="" opacity={showHeart ? 0 : 1} d="M14 32h3v5h2v2h5v3h-5v2h-2v5h-3v-5h-2v-2H7v-3h5v-2h2zM21 28h3v3h-3z" />
            <path data-delivery="" opacity={showHeart ? 1 : 0} d="M7 36h2v-2h5v2h3v-2h5v2h2v6h-2v2h-2v2h-2v2h-5v-2h-2v-2H9v-2H7z" />
            {Array.from({ length: 6 }, (_, i) => (
              <rect key={i} data-spark="" x="14.5" y="40" width="2" height="2" opacity="0" />
            ))}
          </g>
          <path fill="var(--c-accent)" d="M81 7h3v4h4v3h-4v4h-3v-4h-4v-3h4zM91 4h3v3h-3z" />
        </svg>
        <span className="portrait-piko" data-action="wink">
          <span className="portrait-route" aria-hidden="true">
            <span className="portrait-peek">
              <svg viewBox="332 0 76 84" fill="currentColor">
                <g data-bounce=""><Mascot pixel /></g>
              </svg>
            </span>
          </span>
          <button type="button" className="mascot-play" aria-label="Show a heart with Piko"
            aria-pressed={showHeart} disabled={!ready} onClick={toggleHeart} />
        </span>
        <button type="button" className="portrait-photo" aria-label="Show Hafidz’s portrait in color"
          disabled={!ready} aria-pressed={color} data-color={color || hover} onClick={toggleColor}
          onPointerEnter={event => preview(event, true)} onPointerLeave={event => preview(event, false)}>
          <Image src="/portraits/hafidz.webp" width={1122} height={1402} alt="Hafidz Ramadhan" />
          <span className="portrait-wave" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
