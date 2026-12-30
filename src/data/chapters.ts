export const chapters = [
  ['main', 'Intro'],
  ['work', 'Work'],
  ['experience', 'Experience'],
  ['playground', 'Playground'],
  ['about', 'About'],
  ['contact', 'Contact'],
] as const;

export const wheelMedia = '(pointer: fine) and (prefers-reduced-motion: no-preference)';

// Reserve a short reading pause on either side of each interior anchor.
// The first and last transitions meet native scrolling at the page edges.
export function chapterTransition(index: number, last: number, weighted: boolean) {
  const pause = weighted ? 0.025 : 0.06;
  return {
    start: index === 1 ? 0 : pause,
    end: index === last ? 1 : 1 - pause,
  };
}
