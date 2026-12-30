'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { ChapterMenu } from './ChapterNav';
import { BrandLockup } from './BrandLockup';

export function SiteHeader() {
  const path = usePathname();

  useEffect(() => {
    const mobile = matchMedia('(max-width: 760px), (pointer: coarse) and (max-width: 960px) and (max-height: 500px)');
    const body = document.body;
    let pivot = 0;
    const onScroll = () => {
      // Ignore elastic overscroll at either end and small reversals during a swipe.
      const limit = document.documentElement.scrollHeight - window.innerHeight;
      const y = Math.max(0, Math.min(window.scrollY, limit));
      const hidden = body.hasAttribute('data-header-hidden');
      pivot = hidden ? Math.max(pivot, y) : Math.min(pivot, y);
      const show = hidden && (y <= 8 || pivot - y >= 10);
      const hide = !hidden && y >= 32 && y - pivot >= 24;
      if (show || hide) {
        body.toggleAttribute('data-header-hidden', hide);
        pivot = y;
      }
    };
    const reset = () => {
      pivot = window.scrollY;
      body.removeAttribute('data-header-hidden');
      window.removeEventListener('scroll', onScroll);
      if (mobile.matches) window.addEventListener('scroll', onScroll, { passive: true });
    };
    reset();
    mobile.addEventListener('change', reset);
    return () => {
      window.removeEventListener('scroll', onScroll);
      mobile.removeEventListener('change', reset);
      body.removeAttribute('data-header-hidden');
    };
  }, [path]);

  return (
    <header className="site-header">
      <BrandLockup />
      {path !== '/' && <ChapterMenu key={path} />}
    </header>
  );
}
