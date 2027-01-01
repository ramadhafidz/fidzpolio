import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import baseIcon from './piko-tab.svg';

type Mode = 'round' | 'lost' | 'terminal' | 'desktop';
type Eyes = 'open' | 'sleepy' | 'asleep' | 'wake' | 'suspect' | 'puzzled';

function expression(mode: Mode): Eyes {
  if (document.hidden) return 'asleep';
  const mood = document.body.dataset.piko;
  if (mood === 'sleepy' || mood === 'asleep' || mood === 'wake' || mood === 'suspect') return mood;
  return mode === 'lost' ? 'puzzled' : 'open';
}

// Draw at tab size. A single pixel of difference between lids is visible at 16px.
function eyes(mood: Eyes, pixel: boolean) {
  const radius = pixel ? 0 : 1;
  const eye = (x: number, y: number, w: number, h: number) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}"/>`;
  switch (mood) {
    case 'asleep': return eye(4, 10, 3, 1) + eye(9, 10, 3, 1);
    case 'sleepy': return eye(5, 10, 2, 2) + eye(9, 10, 2, 2);
    case 'wake': return eye(4, 7, 3, 6) + eye(9, 7, 3, 6);
    case 'suspect': return eye(4, 10, 3, 1) + eye(9, 9, 3, 3);
    case 'puzzled': return eye(4, 9, 2, 3) + eye(8, 6, 3, 5);
    case 'open': return pixel
      ? eye(5, 8, 2, 4) + eye(9, 8, 2, 4)
      : eye(4.5, 7.5, 2, 4.5) + eye(8.5, 7.5, 2, 4.5);
  }
}

function iconUrl(mode: Mode, mood: Eyes, dark: boolean) {
  const tokens = getComputedStyle(document.documentElement);
  const color = (name: string) => tokens.getPropertyValue('--' + name).trim();
  const ink = color('ink');
  const cream = color('cream');
  const lime = color('c-lime');
  const pixel = mode === 'terminal' || mode === 'desktop';
  const face = mode === 'desktop' ? color('gold') : mode === 'terminal' ? ink : dark ? cream : ink;
  const pupils = mode === 'terminal' ? lime : face === ink ? cream : ink;
  const tip = dark ? lime : color('violet');
  const outline = (mode === 'terminal' && dark) || (mode === 'desktop' && !dark);
  const head = pixel
    ? `<path fill="${face}" stroke="${outline ? pupils : 'none'}" stroke-width="1" paint-order="stroke"
         d="M10 5V2h4v2h-2v1h1v2h2v6h-2v2h-2v1H5v-1H3v-2H1V7h2V5h2V4h5Z"/>
       <path fill="${tip}" d="M12 0h4v4h-4z"/>`
    : `<path d="M10 6 13.5 2.5" stroke="${face}" stroke-width="1.5"/>
       <circle cx="13.5" cy="2.5" r="2.4" fill="${tip}"/>
       <ellipse cx="7.5" cy="9.75" rx="7" ry="6.25" fill="${face}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">${head}<g fill="${pupils}">${eyes(mood, pixel)}</g></svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

export function PikoFavicon({ terminal }: { terminal: boolean }) {
  const path = usePathname();
  const [href, setHref] = useState<string>(baseIcon.src);

  useEffect(() => {
    const theme = matchMedia('(prefers-color-scheme: dark)');
    const route = path === '/pikoos/' || path === '/pikoos' ? 'desktop'
      : document.getElementById('not-found-title') ? 'lost' : 'round';
    let inView = false;
    let previous = '';

    function refresh() {
      const mode = inView ? 'terminal' : route;
      const mood = expression(mode);
      const key = `${mode}:${mood}:${theme.matches}`;
      if (previous === key) return;
      previous = key;
      setHref(mode === 'round' && mood === 'open' && !theme.matches
        ? baseIcon.src : iconUrl(mode, mood, theme.matches));
    }

    const monitor = terminal && path === '/' ? document.querySelector('[data-terminal-log]') : null;
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      refresh();
    });
    if (monitor) visibility.observe(monitor);
    // Reuse the launcher's idle clock, including reduced motion and console overrides.
    const reactions = new MutationObserver(refresh);
    reactions.observe(document.body, { attributeFilter: ['data-piko'] });
    document.addEventListener('visibilitychange', refresh);
    theme.addEventListener('change', refresh);
    refresh();
    return () => {
      visibility.disconnect();
      reactions.disconnect();
      document.removeEventListener('visibilitychange', refresh);
      theme.removeEventListener('change', refresh);
    };
  }, [path, terminal]);

  // React hoists this single link into the head, including in the static export.
  return <link rel="icon" type="image/svg+xml" sizes="any" href={href} />;
}
