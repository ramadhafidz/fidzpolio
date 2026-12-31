'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type PointerEvent } from 'react';
import { useDiscovery } from './Discovery';
import { Mascot } from './Mascot';
import { columns, rows } from './portraitBurst';
import { deliverHeart, enablePhotobomb, revealColor, rippleBubble, stopPortraitMotion } from './portraitMotion';

const noop = () => () => {};
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)');

export function AboutPortrait() {
  const { unlocked } = useDiscovery();
  const ready = useSyncExternalStore(noop, () => true, () => false);
  const art = useRef<HTMLDivElement>(null);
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
    // Touch-only WebKit can synthesize mouse entry when the layout moves.
    if (event.pointerType !== 'mouse') return;
    if (enter && matchMedia('(pointer: coarse) and (any-hover: none)').matches) return;
    if (hover !== enter && !reducedMotion().matches) {
      revealColor(event.currentTarget, enter, event.clientX, event.clientY);
    }
    setHover(enter);
  }

  function ripple(event: MouseEvent<HTMLButtonElement>) {
    if (reducedMotion().matches) return;
    const bubble = art.current!.querySelector<SVGSVGElement>('.portrait-bubble')!;
    rippleBubble(bubble, event.detail ? event : null);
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
        <g data-shock="" fill="none" stroke="var(--c-accent)" strokeWidth=".32">
          <path d="M5 0H4V.5H3V1H2V2H1.5V3H1V4.5 M8 0H9V.5H10V1H11V2H11.5V3H12V4.5
            M5 12H4V11.5H3V11H2V10H1.5V9H1V7.5 M8 12H9V11.5H10V11H11V10H11.5V9H12V7.5" />
        </g>
        <path data-pieces="" fill="var(--c-fg)" />
        <path data-pieces="" fill="var(--c-accent)" />
        <path data-pieces="" fill="var(--c-lime)" />
        <g data-flash="">
          <g transform="translate(6.5 6) scale(.34)">
            <path fill="var(--c-fg)" d="M-1 -18H1V-12H3V-8H5V-10H8V-12H11V-14H14V-11H12V-8H10V-5H8V-3H13V-1H19V1H12V3H8V5H10V8H12V11H14V14H11V12H8V10H5V8H3V13H1V18H-1V12H-3V8H-5V10H-8V12H-11V14H-14V11H-12V8H-10V5H-8V3H-13V1H-19V-1H-12V-3H-8V-5H-10V-8H-12V-11H-14V-14H-11V-12H-8V-10H-5V-8H-3V-13H-1Z" />
            <path fill="var(--c-lime)" d="M-2 -12H2V-7H5V-9H9V-5H7V-2H12V2H7V5H9V9H5V7H2V12H-2V7H-5V9H-9V5H-7V2H-12V-2H-7V-5H-9V-9H-5V-7H-2Z" />
            <path fill="var(--gold)" d="M-2 -8H2V-5H5V-2H8V2H5V5H2V8H-2V5H-5V2H-8V-2H-5V-5H-2Z" />
            <path fill="var(--c-bg)" d="M-2 -5H2V-2H5V2H2V5H-2V2H-5V-2H-2Z" />
          </g>
        </g>
      </svg>
      <div className="portrait-art" ref={art}>
        <svg className="portrait-bubble" data-heart={showHeart} viewBox="0 0 100 94" shapeRendering="crispEdges" aria-hidden="true">
          <defs>
            <pattern id="portrait-dots" width="3" height="3" patternUnits="userSpaceOnUse">
              <rect width="1" height="1" fill="var(--c-bg)" opacity=".15" />
            </pattern>
            <path id="portrait-frame" d="M12 22H88V26H94V32H98V74H94V80H88V84H80V94H74V90H68V84H12V80H6V74H2V32H6V26H12Z" />
            <clipPath id="portrait-ripple-mask"><use href="#portrait-frame" /></clipPath>
          </defs>
          <use href="#portrait-frame" fill="var(--c-accent)" />
          <use href="#portrait-frame" fill="url(#portrait-dots)" />
          <g clipPath="url(#portrait-ripple-mask)">
            <rect data-ripple="" width="100" height="94" fill="var(--violet-deep)" />
            <rect data-ripple="" width="100" height="94" fill="var(--lavender)" />
            <rect data-ripple="" width="100" height="94" fill="var(--c-bg)" />
          </g>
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
        <button type="button" className="portrait-photo" aria-label="Send a pixel ripple behind Hafidz’s portrait"
          disabled={!ready} data-color={hover} onClick={ripple}
          onPointerEnter={event => preview(event, true)} onPointerLeave={event => preview(event, false)}>
          <Image src="/portraits/hafidz.webp" width={1122} height={1402} alt="Hafidz Ramadhan" />
          <span className="portrait-wave" aria-hidden="true" />
          {/* Trace only the hit area. The filter keeps the finer strands of hair visible. */}
          <svg className="portrait-hit" viewBox="0 0 100 94" aria-hidden="true">
            <path fill="transparent" d="M49 7Q57 5 62 9L69 15L71 19L74 18Q75 26 69 35L68 40L66 42
              Q65 47 63 50L61 56Q63 59 70 61Q78 65 80 75L83 84H80V94H74V90H68V84H12V80Q17 66 31 58L41 52
              Q38 50 39 44L34 39L33 33L29 29L32 28Q29 24 32 21Q31 15 39 11Q42 8 49 7Z" />
          </svg>
        </button>
      </div>
    </div>
  );
}
