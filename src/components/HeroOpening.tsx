'use client';

import { useLayoutEffect } from 'react';
import { Mascot } from './Mascot';
import { PixelFlash } from './PixelFlash';

// Trigger the wake state before paint without rendering a <script> tag inside React components.
// LedgerField removes data-wake once the intro finishes or is interrupted.
export function HeroOpening() {
  useLayoutEffect(() => {
    if (
      location.pathname !== '/' ||
      location.hash ||
      window.scrollY ||
      document.hidden ||
      !matchMedia('(prefers-reduced-motion: no-preference)').matches ||
      document.documentElement.hasAttribute('data-wake')
    ) return;
    try {
      const key = 'fidzpolio.piko-intro';
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, 'seen');
    } catch {
      // Still play the intro if sessionStorage is blocked.
    }
    document.documentElement.setAttribute('data-wake', '');
  }, []);

  return (
    <>
      <svg className="hero-piko" viewBox="326 -3 88 88" aria-hidden="true" focusable="false" fill="currentColor">
        <Mascot pixel />
      </svg>
      <svg className="hero-flash" viewBox="-20 -20 40 40" aria-hidden="true" focusable="false">
        <PixelFlash />
      </svg>
    </>
  );
}
