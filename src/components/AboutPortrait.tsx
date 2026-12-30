'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useDiscovery } from './Discovery';
import { Mascot } from './Mascot';
import { pixelMask } from './pixelMask';

const noop = () => () => {};

export function AboutPortrait() {
  const { unlocked } = useDiscovery();
  const ready = useSyncExternalStore(noop, () => true, () => false);
  const photo = useRef<HTMLButtonElement>(null);
  const [color, setColor] = useState(false);
  const [smile, setSmile] = useState<boolean | null>(null);
  const [loaded, setLoaded] = useState(false);
  const smiling = !!smile && loaded;
  const edge = smiling ? 100 : -18;

  // Show the Channel 00 reward after the visitor actually reaches the portrait.
  // A deliberate tap on Piko always takes priority over the automatic reveal.
  useEffect(() => {
    if (!unlocked || smile !== null) return;
    let timer: number;
    const observer = new IntersectionObserver(([entry]) => {
      window.clearTimeout(timer);
      if (entry.intersectionRatio >= 0.8) {
        timer = window.setTimeout(() => setSmile(true), 1000);
      }
    }, { threshold: 0.8 });
    observer.observe(photo.current!);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [unlocked, smile]);

  return (
    <div className="portrait">
      <svg width="0" height="0" aria-hidden="true">
        {/* Key the neutral studio backdrop in sRGB. Keep the warm skin tones
            and dark hair, with fractional alpha at the silhouette. */}
        <filter id="studio-cutout" colorInterpolationFilters="sRGB">
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  10 -5 -10 3 0" />
        </filter>
      </svg>
      <span className="portrait-seed" aria-hidden="true">
        <svg viewBox="320 1 100 100" fill="currentColor"><Mascot pixel /></svg>
        {Array.from({ length: 16 }, (_, i) => <i key={i} />)}
      </span>
      <div className="portrait-art">
        <svg className="portrait-bubble" viewBox="0 0 100 94" shapeRendering="crispEdges" aria-hidden="true">
          <defs>
            <pattern id="portrait-dots" width="3" height="3" patternUnits="userSpaceOnUse">
              <rect width="1" height="1" fill="var(--c-bg)" opacity=".15" />
            </pattern>
            <path id="portrait-frame" d="M12 22H88V26H94V32H98V74H94V80H88V84H80V94H74V90H68V84H12V80H6V74H2V32H6V26H12Z" />
          </defs>
          <use href="#portrait-frame" fill="var(--c-accent)" />
          <use href="#portrait-frame" fill="url(#portrait-dots)" />
          <path fill="var(--c-lime)" d={smiling
            ? 'M7 36h2v-2h5v2h3v-2h5v2h2v6h-2v2h-2v2h-2v2h-5v-2h-2v-2H9v-2H7z'
            : 'M14 32h3v5h2v2h5v3h-5v2h-2v5h-3v-5h-2v-2H7v-3h5v-2h2zM21 28h3v3h-3z'} />
          <path fill="var(--c-accent)" d="M81 7h3v4h4v3h-4v4h-3v-4h-4v-3h4zM91 4h3v3h-3z" />
        </svg>
        <span className="portrait-piko" data-action="wink">
          <span className="portrait-peek">
            <svg viewBox="332 0 76 84" fill="currentColor" aria-hidden="true">
              <g data-bounce=""><Mascot pixel /></g>
              <g fill="var(--c-accent)">
                <path data-heart="" opacity="0" d="M320 30v-9h4v-4h7v4h4v-4h7v4h4v9h-4v4h-4v4h-3v3h-4v-3h-3v-4h-4v-4z" />
                <path data-heart="" opacity="0" d="M403 55v-6h3v-3h5v3h3v-3h5v3h3v6h-3v3h-3v3h-2v2h-3v-2h-2v-3h-3v-3z" />
              </g>
            </svg>
          </span>
          <button type="button" className="mascot-play" aria-label="Make Hafidz smile with Piko"
            aria-pressed={smiling} disabled={!ready} onClick={() => setSmile(!smile)} />
        </span>
        <button type="button" className="portrait-photo" aria-label="Show Hafidz’s portrait in color"
          ref={photo} disabled={!ready} aria-pressed={color} onClick={() => setColor(!color)}>
          <Image src="/portraits/hafidz.webp" width={1122} height={1402} alt="Hafidz Ramadhan"
            style={{ clipPath: pixelMask(edge, 'right') }} />
          {(smile || loaded) && (
            <Image src="/portraits/hafidz-smile.webp" loading="eager" width={1122} height={1402} alt=""
              onLoad={() => setLoaded(true)} onError={() => setSmile(false)} style={{ clipPath: pixelMask(edge) }} />
          )}
        </button>
      </div>
    </div>
  );
}
