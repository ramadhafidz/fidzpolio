'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useDiscovery, type IdeaGlyph } from './Discovery';

const noop = () => () => {};

const states: { word: string; glyph: IdeaGlyph; offsetX: number; paths: string[] }[] = [
  {
    word: 'ideas',
    glyph: 'lightbulb',
    offsetX: 0,
    paths: [
      'M0 0H2V2H0ZM0 3H2V10H0Z',
      'M8 0H10V10H4V9H3V4H4V3H8ZM5 5V8H8V5Z',
      'M12 3H17V4H18V7H13V8H18V10H12V9H11V4H12ZM13 4.5V5.5H16V4.5Z',
      'M19 3H25V4H26V10H20V9H19V6H20V5.5H24V4.5H19ZM21 7V8.5H24V7Z',
      'M28 3H34V4.75H29V5.5H33V6.5H34V9H33V10H27V8.25H32V7.25H28V6.25H27V4H28Z',
    ],
  },
  {
    word: 'bugs',
    glyph: 'bug',
    offsetX: 2.0,
    paths: [
      'M0 0H2V3H6V4H7V9H6V10H0ZM2 5V8H5V5Z',
      'M8 3H10V8H13V3H15V10H9V9H8Z',
      'M17 2H23V9H22V10H16V8.5H21V7.5H17V6.5H16V3H17ZM18 3.5V5.5H21V3.5Z',
      'M25 3H31V4.75H27V5.5H30V6.5H31V9H30V10H25V8.25H29V7.25H26V6.25H25Z',
    ],
  },
  {
    word: 'hacks',
    glyph: 'terminal',
    offsetX: 0.5,
    paths: [
      'M0 0H2V3H5V4H6V10H4V5H2V10H0Z',
      'M7 3H12V4H13V10H8V9H7V6H8V5.5H11V4.5H7ZM9 7V8.5H11V7Z',
      'M14 4H15V3H19V5H16V8H19V10H15V9H14Z',
      'M20 0H22V5H23V4H24V3H26V5H25V6H24V7H25V8H26V10H24V9H23V8H22V10H20Z',
      'M27 3H33V4.75H29V5.5H32V6.5H33V9H32V10H27V8.25H31V7.25H28V6.25H27Z',
    ],
  },
  {
    word: 'fixes',
    glyph: 'check',
    offsetX: 3.5,
    paths: [
      'M1 0H5V2H3V3H5V5H3V10H1V5H0V3H1Z',
      'M6 0H8V2H6ZM6 3H8V10H6Z',
      'M9 3H11V5H13V3H15V5H14V6H13V7H14V8H15V10H13V8H11V10H9V8H10V7H11V6H10V5H9Z',
      'M16 4H17V3H21V4H22V7H18V8H22V10H17V9H16ZM18 4.5V5.5H20V4.5Z',
      'M23 3H29V4.75H25V5.5H28V6.5H29V9H28V10H23V8.25H27V7.25H24V6.25H23Z',
    ],
  },
];

export function HeroIdea() {
  const ready = useSyncExternalStore(noop, () => true, () => false);
  const { glyph, discover } = useDiscovery();
  const [index, setIndex] = useState(() => Math.max(0, states.findIndex(state => state.glyph === glyph)));
  const targetIndex = useRef(index);
  const swapTimer = useRef(0);
  const pop = useRef<Animation | null>(null);
  const current = states[index];

  useEffect(() => () => {
    window.clearTimeout(swapTimer.current);
    pop.current?.cancel();
  }, []);

  function cycle(button: HTMLButtonElement) {
    const next = (targetIndex.current + 1) % states.length;
    targetIndex.current = next;
    const entry = states[next];
    discover(entry.glyph);
    window.clearTimeout(swapTimer.current);
    pop.current?.cancel();

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setIndex(next);
    } else {
      // The button stays clickable throughout the wipe, even on rapid taps.
      pop.current = button.querySelector('svg')!.animate([
        { clipPath: 'inset(-12% -12% -12% -12%)', scale: '1', translate: '0 0' },
        { clipPath: 'inset(-12% -12% 100% -12%)', scale: '0.94', translate: '0 0.03em', offset: 0.32 },
        { clipPath: 'inset(-12% -12% 100% -12%)', scale: '0.94', translate: '0 -0.02em', offset: 0.42 },
        { clipPath: 'inset(-12% -12% -12% -12%)', scale: '1.03', translate: '0 -0.02em', offset: 0.78 },
        { clipPath: 'inset(-12% -12% -12% -12%)', scale: '1', translate: '0 0' },
      ], { duration: 380, easing: 'steps(6, end)' });
      swapTimer.current = window.setTimeout(() => setIndex(next), 130);
    }

    const host = button.closest('.hero');
    const box = button.getBoundingClientRect();
    host?.dispatchEvent(new CustomEvent('idea-burst', {
      detail: {
        glyph: entry.glyph,
        clientX: box.left + box.width / 2,
        clientY: box.top + box.height / 2,
      },
    }));
  }

  return (
    <button type="button" disabled={!ready} className="hero__idea hero__word" onClick={event => cycle(event.currentTarget)}>
      <span className="sr-only">{current.word}</span>
      <svg viewBox="0 0 34 10" fill="currentColor" fillRule="evenodd" aria-hidden="true">
        <g transform={current.offsetX ? `translate(${current.offsetX} 0)` : undefined}>
          {current.paths.map(d => <path key={d} d={d} />)}
        </g>
      </svg>
    </button>
  );
}
