'use client';

import { useEffect, useRef, useState } from 'react';
import { chapters, chapterTransition, wheelMedia } from '@/data/chapters';

export function ChapterNav() {
  const [current, setCurrent] = useState(0);
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const details = menu.current!;
    const container = details.closest('.chapters')!;
    const wheel = matchMedia(wheelMedia);
    const targets = chapters.map(([id]) => document.getElementById(id)!);
    let offsets: number[] = [];
    let active = -1;
    const update = () => {
      const index = Math.max(0, offsets.findLastIndex(offset => window.scrollY >= offset));
      if (active === index) return;
      active = index;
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
      if (horizontal) details.open = false;
      update();
    };
    const closeOutside = (event: Event) => {
      if (!details.contains(event.target as Node)) details.open = false;
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && details.open) {
        details.open = false;
        details.querySelector('summary')?.focus();
      }
    };
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    container.querySelectorAll('.chapter').forEach(panel => observer.observe(panel));
    measure();
    wheel.addEventListener('change', measure);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', measure);
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', escape);
    return () => {
      observer.disconnect();
      wheel.removeEventListener('change', measure);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', measure);
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
      document.removeEventListener('keydown', escape);
    };
  }, []);

  const links = chapters.map(([id, title], i) => (
    <a key={id} href={'#' + id} aria-current={i === current ? 'location' : undefined}
      onClick={() => { if (menu.current) menu.current.open = false; }}>
      <span aria-hidden="true">0{i + 1}</span>{title}
    </a>
  ));

  return (
    <>
      <nav aria-label="Sections" className="chapter-nav wrap mono">{links}</nav>
      <details className="chapter-menu mono" ref={menu}>
        <summary>Index <span aria-hidden="true">0{current + 1}</span></summary>
        <nav aria-label="Sections">{links}</nav>
      </details>
    </>
  );
}
