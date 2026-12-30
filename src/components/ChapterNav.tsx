'use client';

import { useContext, useEffect, useRef, useState } from 'react';
import { chapters, chapterTransition, wheelMedia } from '@/data/chapters';
import { OpenChat } from './chat/Chat';
import { Mascot } from './Mascot';

function Marker() {
  return (
    <svg className="chapter-marker" aria-hidden="true" viewBox="338 1 70 80" fill="currentColor">
      <Mascot pixel />
    </svg>
  );
}

export function ChapterNav() {
  const [current, setCurrent] = useState(0);
  const desktop = useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = desktop.current!;
    const marker = nav.querySelector('svg')!;
    const links = Array.from(nav.querySelectorAll('a'));
    const container = nav.closest('.chapters')!;
    const wheel = matchMedia(wheelMedia);
    const targets = chapters.map(([id]) => document.getElementById(id)!);
    let offsets: number[] = [];
    let centers: number[] = [];
    let active = -1;
    const update = () => {
      const index = Math.max(0, offsets.findLastIndex(offset => window.scrollY >= offset));
      if (active === index) return;
      active = index;
      if (centers.length) marker.style.transform = `translateX(${centers[index]}px)`;
      setCurrent(index);
    };
    const measure = () => {
      const horizontal = container.classList.contains('is-horizontal');
      const tops = targets.map(target => target.getBoundingClientRect().top + window.scrollY);
      // Contact follows the horizontal sequence in normal document flow.
      offsets = tops.map((top, i) => {
        if (!horizontal || i === targets.length - 1) return top - innerHeight * 0.35;
        if (!i) return 0;
        const { start, end } = chapterTransition(i, targets.length - 2, wheel.matches);
        return tops[i - 1] + (top - tops[i - 1]) * ((start + end) / 2);
      });
      // Measure only on layout changes. Scrolling just moves the shared marker.
      centers = horizontal ? links.map(link => link.offsetLeft + link.offsetWidth / 2) : [];
      active = -1;
      update();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    observer.observe(nav);
    container.querySelectorAll('.chapter').forEach(panel => observer.observe(panel));
    measure();
    wheel.addEventListener('change', measure);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      wheel.removeEventListener('change', measure);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', measure);
    };
  }, []);

  return (
    <>
      <nav aria-label="Sections" className="chapter-nav" ref={desktop}>
        {chapters.map(([id, title], i) => (
          <a key={id} href={'#' + id} aria-current={i === current ? 'location' : undefined}>{title}</a>
        ))}
        <Marker />
      </nav>
      <ChapterMenu current={current} />
    </>
  );
}

export function ChapterMenu({ current }: { current?: number }) {
  const menu = useRef<HTMLDetailsElement>(null);
  const launch = useContext(OpenChat);

  useEffect(() => {
    const details = menu.current!;
    const summary = details.querySelector('summary')!;
    const closeOutside = (event: Event) => {
      if (!details.contains(event.target as Node)) details.open = false;
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && details.open) {
        details.open = false;
        summary.focus();
      }
    };
    const observer = new ResizeObserver(() => {
      if (!summary.offsetWidth) details.open = false;
    });
    observer.observe(summary);
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', escape);
    return () => {
      observer.disconnect();
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
      document.removeEventListener('keydown', escape);
    };
  }, []);

  const closeMenu = () => { if (menu.current) menu.current.open = false; };
  const ask = () => {
    const summary = menu.current?.querySelector('summary');
    closeMenu();
    if (summary) launch(summary);
  };

  return (
    <details className="chapter-menu" ref={menu}>
      <summary><span>Menu</span><span>Close</span><i aria-hidden="true" /></summary>
      <nav aria-label="Sections">
        {chapters.map(([id, title], i) => (
          <a key={id} href={(current === undefined ? '/#' : '#') + id}
            aria-current={i === current ? 'location' : undefined} onClick={closeMenu}>
            {i === current && <Marker />}
            {title}
            <sup className="mono" aria-hidden="true">0{i + 1}</sup>
          </a>
        ))}
        <button type="button" className="chapter-ask" aria-haspopup="dialog" onClick={ask}>
          <Marker />
          Ask my AI
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d="M4 0h16v16h-4V7h-3v3h-3v3H7v3H4v4H0v-4h3v-4h3V9h3V6h3V4H4Z" />
          </svg>
        </button>
      </nav>
      <button type="button" className="chapter-backdrop" tabIndex={-1} aria-label="Close menu" onClick={closeMenu} />
    </details>
  );
}
